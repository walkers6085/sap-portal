import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getIntegrationClients, getReadyTransitionName } from '@/lib/integrations';
import { buildJiraQualityReportComment } from '@/lib/quality-gate/evaluator';
import { recheckSingleIssue } from '@/lib/quality-gate/sync-service';

const ActionBodySchema = z.object({
  action: z.enum(['RECHECK', 'ADVANCE_JIRA', 'COMMENT_JIRA', 'MOCK_APPROVE']),
  actor: z.string().trim().min(1).max(80).optional(),
  transitionName: z.string().trim().min(1).max(120).optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await context.params;
    const jiraKey = decodeURIComponent(key).trim().toUpperCase();

    const json = await request.json().catch(() => null);
    const parsed = ActionBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Некорректное тело запроса', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { action, actor = 'SAP Lead', transitionName } = parsed.data;
    const issueRow = await prisma.sapIssue.findUnique({
      where: { jiraKey },
      include: {
        confluenceApproval: true,
        validations: true,
      },
    });

    if (!issueRow) {
      return NextResponse.json({ error: `Задача ${jiraKey} не найдена` }, { status: 404 });
    }

    const { mode, jira, confluence } = getIntegrationClients();

    if (action === 'RECHECK') {
      const { saved, evaluation } = await recheckSingleIssue(jiraKey);
      await prisma.actionLog.create({
        data: {
          issueId: saved.id,
          action: 'RECHECK',
          actor,
          details: `Повторная проверка Quality Gate: ${evaluation.gateStatus} (${evaluation.gateScore}%)`,
        },
      });
      const updated = await prisma.sapIssue.findUnique({
        where: { jiraKey },
        include: {
          confluenceApproval: true,
          validations: { orderBy: { id: 'asc' } },
          actions: { orderBy: { createdAt: 'desc' }, take: 10 },
        },
      });
      return NextResponse.json({
        ok: true,
        message: `Проверка ${jiraKey} обновлена: ${evaluation.gateStatus} (${evaluation.gateScore}%)`,
        issue: updated,
      });
    }

    if (action === 'MOCK_APPROVE') {
      if (mode !== 'mock' || !confluence.mockApprove) {
        return NextResponse.json(
          { error: 'MOCK_APPROVE доступен только в режиме INTEGRATION_MODE=mock' },
          { status: 400 }
        );
      }
      if (!issueRow.confluencePageId) {
        return NextResponse.json(
          { error: `У задачи ${jiraKey} нет привязанной страницы Confluence` },
          { status: 400 }
        );
      }
      const approved = await confluence.mockApprove(issueRow.confluencePageId, actor);
      if (!approved) {
        return NextResponse.json(
          { error: `Страница Confluence ${issueRow.confluencePageId} не найдена в mock-хранилище` },
          { status: 404 }
        );
      }

      const { saved, evaluation } = await recheckSingleIssue(jiraKey);
      await prisma.actionLog.create({
        data: {
          issueId: saved.id,
          action: 'MOCK_APPROVE',
          actor,
          details: `Техспека согласована (${actor}), новый статус Gate: ${evaluation.gateStatus}`,
        },
      });

      const updated = await prisma.sapIssue.findUnique({
        where: { jiraKey },
        include: {
          confluenceApproval: true,
          validations: { orderBy: { id: 'asc' } },
          actions: { orderBy: { createdAt: 'desc' }, take: 10 },
        },
      });
      return NextResponse.json({
        ok: true,
        message: `Техспека по ${jiraKey} согласована, Quality Gate пересчитан (${evaluation.gateStatus})`,
        issue: updated,
      });
    }

    if (action === 'COMMENT_JIRA') {
      const evaluationLike = {
        gateStatus: issueRow.gateStatus as 'READY' | 'PENDING_APPROVAL' | 'NEEDS_FIX',
        gateScore: issueRow.gateScore,
        passedRules: issueRow.passedRules,
        totalRules: issueRow.totalRules,
        blockerFailures: issueRow.validations.filter((v) => !v.passed && v.severity === 'BLOCKER').length,
        warningFailures: issueRow.validations.filter((v) => !v.passed && v.severity === 'WARNING').length,
        results: issueRow.validations.map((v) => ({
          ruleCode: v.ruleCode,
          ruleTitle: v.ruleTitle,
          severity: v.severity as 'BLOCKER' | 'WARNING',
          passed: v.passed,
          message: v.message,
        })),
      };
      const commentBody = buildJiraQualityReportComment(jiraKey, evaluationLike);
      const res = await jira.addComment(jiraKey, commentBody);

      await prisma.actionLog.create({
        data: {
          issueId: issueRow.id,
          action: 'COMMENT_JIRA',
          actor,
          details: res.message,
        },
      });

      const updated = await prisma.sapIssue.findUnique({
        where: { jiraKey },
        include: {
          confluenceApproval: true,
          validations: { orderBy: { id: 'asc' } },
          actions: { orderBy: { createdAt: 'desc' }, take: 10 },
        },
      });
      return NextResponse.json({
        ok: res.ok,
        message: res.message,
        issue: updated,
      });
    }

    // ADVANCE_JIRA
    if (issueRow.gateStatus !== 'READY') {
      return NextResponse.json(
        {
          error: `Перевод ${jiraKey} в разработку заблокирован Quality Gate (текущий статус: ${issueRow.gateStatus}). Закройте все BLOCKER-правила.`,
        },
        { status: 409 }
      );
    }

    const targetTransition = transitionName || getReadyTransitionName();
    const transitionResult = await jira.transitionIssue(jiraKey, targetTransition);

    if (!transitionResult.ok) {
      return NextResponse.json({ error: transitionResult.message }, { status: 422 });
    }

    await prisma.sapIssue.update({
      where: { id: issueRow.id },
      data: {
        status: transitionResult.newStatus,
        jiraUpdatedAt: new Date(),
      },
    });

    await prisma.actionLog.create({
      data: {
        issueId: issueRow.id,
        action: 'ADVANCE_JIRA',
        actor,
        details: transitionResult.message,
      },
    });

    const updated = await prisma.sapIssue.findUnique({
      where: { jiraKey },
      include: {
        confluenceApproval: true,
        validations: { orderBy: { id: 'asc' } },
        actions: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });

    return NextResponse.json({
      ok: true,
      message: transitionResult.message,
      issue: updated,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка выполнения действия' },
      { status: 500 }
    );
  }
}
