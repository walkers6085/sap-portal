import { prisma } from '../db';
import { getIntegrationClients, getIntegrationMode, getIntegrationStatusSummary } from '../integrations';
import type { ConfluenceDocumentResult, JiraIssueDTO } from '../integrations/types';
import { evaluateQualityGate, type QualityGateEvaluation } from './evaluator';
import { DEFAULT_GATE_RULES, type GateRuleDefinition } from './rules';

const globalForBootstrap = globalThis as unknown as {
  __sapRulesPromise?: Promise<void> | null;
  __sapBootstrapPromise?: Promise<void> | null;
};

export async function ensureDefaultRules(): Promise<void> {
  const count = await prisma.gateRuleConfig.count();
  if (count >= DEFAULT_GATE_RULES.length) return;

  if (!globalForBootstrap.__sapRulesPromise) {
    globalForBootstrap.__sapRulesPromise = (async () => {
      await prisma.$transaction(
        DEFAULT_GATE_RULES.map((rule) =>
          prisma.gateRuleConfig.upsert({
            where: { code: rule.code },
            update: {},
            create: rule,
          })
        )
      );
    })().finally(() => {
      globalForBootstrap.__sapRulesPromise = null;
    });
  }

  await globalForBootstrap.__sapRulesPromise;
}

export async function getRuleDefinitions(): Promise<GateRuleDefinition[]> {
  await ensureDefaultRules();
  const rows = await prisma.gateRuleConfig.findMany({
    orderBy: { sortOrder: 'asc' },
  });
  return rows.map((r) => ({
    code: r.code,
    title: r.title,
    description: r.description,
    enabled: r.enabled,
    severity: r.severity === 'WARNING' ? 'WARNING' : 'BLOCKER',
    sortOrder: r.sortOrder,
    configJson: r.configJson,
  }));
}

async function persistEvaluatedIssue(
  issue: JiraIssueDTO,
  docResult: ConfluenceDocumentResult | null,
  evaluation: QualityGateEvaluation
) {
  const savedIssue = await prisma.sapIssue.upsert({
    where: { jiraKey: issue.jiraKey },
    update: {
      summary: issue.summary,
      issueType: issue.issueType,
      status: issue.status,
      priority: issue.priority,
      assigneeName: issue.assigneeName,
      assigneeKey: issue.assigneeKey,
      epicKey: issue.epicKey,
      epicName: issue.epicName,
      storyKey: issue.storyKey,
      storySummary: issue.storySummary,
      sapModule: issue.sapModule,
      storyPoints: issue.storyPoints,
      description: issue.description,
      jiraUrl: issue.jiraUrl,
      confluenceUrl: issue.confluenceUrl,
      confluencePageId: docResult?.page.pageId ?? null,
      gateStatus: evaluation.gateStatus,
      gateScore: evaluation.gateScore,
      passedRules: evaluation.passedRules,
      totalRules: evaluation.totalRules,
      jiraUpdatedAt: issue.jiraUpdatedAt ? new Date(issue.jiraUpdatedAt) : null,
      lastSyncedAt: new Date(),
    },
    create: {
      jiraKey: issue.jiraKey,
      summary: issue.summary,
      issueType: issue.issueType,
      status: issue.status,
      priority: issue.priority,
      assigneeName: issue.assigneeName,
      assigneeKey: issue.assigneeKey,
      epicKey: issue.epicKey,
      epicName: issue.epicName,
      storyKey: issue.storyKey,
      storySummary: issue.storySummary,
      sapModule: issue.sapModule,
      storyPoints: issue.storyPoints,
      description: issue.description,
      jiraUrl: issue.jiraUrl,
      confluenceUrl: issue.confluenceUrl,
      confluencePageId: docResult?.page.pageId ?? null,
      gateStatus: evaluation.gateStatus,
      gateScore: evaluation.gateScore,
      passedRules: evaluation.passedRules,
      totalRules: evaluation.totalRules,
      jiraUpdatedAt: issue.jiraUpdatedAt ? new Date(issue.jiraUpdatedAt) : null,
      lastSyncedAt: new Date(),
    },
  });

  if (docResult) {
    await prisma.confluenceApproval.upsert({
      where: { issueId: savedIssue.id },
      update: {
        pageId: docResult.page.pageId,
        title: docResult.page.title,
        spaceKey: docResult.page.spaceKey,
        pageUrl: docResult.page.pageUrl,
        authorName: docResult.page.authorName,
        currentVersion: docResult.page.currentVersion,
        approvedVersion: docResult.approval.approvedVersion,
        workflowState: docResult.approval.workflowState,
        isApproved: docResult.approval.isApproved,
        provider: docResult.approval.provider,
        approversJson: JSON.stringify(docResult.approval.approvers),
        sectionsJson: JSON.stringify(docResult.page.sections),
        checkedAt: new Date(),
      },
      create: {
        issueId: savedIssue.id,
        pageId: docResult.page.pageId,
        title: docResult.page.title,
        spaceKey: docResult.page.spaceKey,
        pageUrl: docResult.page.pageUrl,
        authorName: docResult.page.authorName,
        currentVersion: docResult.page.currentVersion,
        approvedVersion: docResult.approval.approvedVersion,
        workflowState: docResult.approval.workflowState,
        isApproved: docResult.approval.isApproved,
        provider: docResult.approval.provider,
        approversJson: JSON.stringify(docResult.approval.approvers),
        sectionsJson: JSON.stringify(docResult.page.sections),
        checkedAt: new Date(),
      },
    });
  } else {
    await prisma.confluenceApproval.deleteMany({
      where: { issueId: savedIssue.id },
    });
  }

  await prisma.$transaction([
    prisma.validationResult.deleteMany({ where: { issueId: savedIssue.id } }),
    prisma.validationResult.createMany({
      data: evaluation.results.map((r) => ({
        issueId: savedIssue.id,
        ruleCode: r.ruleCode,
        ruleTitle: r.ruleTitle,
        severity: r.severity,
        passed: r.passed,
        message: r.message,
      })),
    }),
  ]);

  return savedIssue;
}

export async function syncIssues(jql?: string): Promise<{
  mode: string;
  issuesCount: number;
  readyCount: number;
  status: 'SUCCESS' | 'ERROR';
  message: string;
}> {
  const { mode, jira, confluence } = getIntegrationClients();
  try {
    const rules = await getRuleDefinitions();
    const jiraIssues = await jira.fetchIssues(jql);
    let readyCount = 0;

    for (const issue of jiraIssues) {
      let docResult: ConfluenceDocumentResult | null = null;
      if (issue.confluenceUrl) {
        try {
          docResult = await confluence.getDocumentWithApproval(issue.confluenceUrl);
        } catch {
          docResult = null;
        }
      }

      const evaluation = evaluateQualityGate(issue, docResult, rules);
      if (evaluation.gateStatus === 'READY') {
        readyCount += 1;
      }

      await persistEvaluatedIssue(issue, docResult, evaluation);
    }

    const message = `Синхронизировано задач: ${jiraIssues.length} (готовы к разработке: ${readyCount})`;
    await prisma.syncLog.create({
      data: {
        mode,
        issuesCount: jiraIssues.length,
        readyCount,
        status: 'SUCCESS',
        message,
      },
    });

    return {
      mode,
      issuesCount: jiraIssues.length,
      readyCount,
      status: 'SUCCESS',
      message,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Неизвестная ошибка синхронизации';
    await prisma.syncLog.create({
      data: {
        mode,
        issuesCount: 0,
        readyCount: 0,
        status: 'ERROR',
        message,
      },
    });
    return {
      mode,
      issuesCount: 0,
      readyCount: 0,
      status: 'ERROR',
      message,
    };
  }
}

export async function ensureBootstrapped(): Promise<void> {
  await ensureDefaultRules();
  const [issueCount, syncCount] = await Promise.all([
    prisma.sapIssue.count(),
    prisma.syncLog.count(),
  ]);
  if ((issueCount === 0 || syncCount === 0) && getIntegrationMode() === 'mock') {
    if (!globalForBootstrap.__sapBootstrapPromise) {
      globalForBootstrap.__sapBootstrapPromise = syncIssues()
        .then(() => undefined)
        .finally(() => {
          globalForBootstrap.__sapBootstrapPromise = null;
        });
    }
    await globalForBootstrap.__sapBootstrapPromise;
  }
}

export async function recheckSingleIssue(jiraKey: string) {
  const { jira, confluence } = getIntegrationClients();
  const rules = await getRuleDefinitions();
  const issue = await jira.fetchIssue(jiraKey);

  if (!issue) {
    throw new Error(`Задача ${jiraKey} не найдена в Jira`);
  }

  let docResult: ConfluenceDocumentResult | null = null;
  if (issue.confluenceUrl) {
    docResult = await confluence.getDocumentWithApproval(issue.confluenceUrl).catch(() => null);
  }

  const evaluation = evaluateQualityGate(issue, docResult, rules);
  const saved = await persistEvaluatedIssue(issue, docResult, evaluation);
  return { saved, issue, docResult, evaluation };
}

export async function recheckAllStoredIssues(): Promise<number> {
  const rules = await getRuleDefinitions();
  const stored = await prisma.sapIssue.findMany({
    include: { confluenceApproval: true },
  });

  for (const row of stored) {
    const dto: JiraIssueDTO = {
      jiraKey: row.jiraKey,
      summary: row.summary,
      issueType: row.issueType,
      status: row.status,
      priority: row.priority,
      assigneeName: row.assigneeName,
      assigneeKey: row.assigneeKey,
      epicKey: row.epicKey,
      epicName: row.epicName,
      storyKey: row.storyKey,
      storySummary: row.storySummary,
      sapModule: row.sapModule,
      storyPoints: row.storyPoints,
      description: row.description,
      jiraUrl: row.jiraUrl,
      confluenceUrl: row.confluenceUrl,
      jiraUpdatedAt: row.jiraUpdatedAt ? row.jiraUpdatedAt.toISOString() : null,
    };

    const docResult: ConfluenceDocumentResult | null = row.confluenceApproval
      ? {
          page: {
            pageId: row.confluenceApproval.pageId,
            title: row.confluenceApproval.title,
            spaceKey: row.confluenceApproval.spaceKey,
            pageUrl: row.confluenceApproval.pageUrl,
            authorName: row.confluenceApproval.authorName,
            currentVersion: row.confluenceApproval.currentVersion,
            sections: JSON.parse(row.confluenceApproval.sectionsJson) as string[],
          },
          approval: {
            pageId: row.confluenceApproval.pageId,
            workflowState: row.confluenceApproval.workflowState as ConfluenceDocumentResult['approval']['workflowState'],
            isApproved: row.confluenceApproval.isApproved,
            approvedVersion: row.confluenceApproval.approvedVersion,
            provider: row.confluenceApproval.provider as ConfluenceDocumentResult['approval']['provider'],
            approvers: JSON.parse(row.confluenceApproval.approversJson),
          },
        }
      : null;

    const evaluation = evaluateQualityGate(dto, docResult, rules);
    await persistEvaluatedIssue(dto, docResult, evaluation);
  }

  return stored.length;
}

export async function getPortalSnapshot() {
  await ensureBootstrapped();

  const [rawIssues, rawLastSync, rawRules] = await Promise.all([
    prisma.sapIssue.findMany({
      include: {
        confluenceApproval: true,
        validations: { orderBy: { id: 'asc' } },
        actions: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
      orderBy: [{ jiraUpdatedAt: 'desc' }, { jiraKey: 'asc' }],
    }),
    prisma.syncLog.findFirst({
      orderBy: { createdAt: 'desc' },
    }),
    prisma.gateRuleConfig.findMany({
      orderBy: { sortOrder: 'asc' },
    }),
  ]);

  const issues = rawIssues.map((issue) => ({
    ...issue,
    gateStatus: issue.gateStatus as 'READY' | 'PENDING_APPROVAL' | 'NEEDS_FIX',
    jiraUpdatedAt: issue.jiraUpdatedAt ? issue.jiraUpdatedAt.toISOString() : null,
    lastSyncedAt: issue.lastSyncedAt.toISOString(),
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
    confluenceApproval: issue.confluenceApproval
      ? {
          ...issue.confluenceApproval,
          checkedAt: issue.confluenceApproval.checkedAt.toISOString(),
          updatedAt: issue.confluenceApproval.updatedAt.toISOString(),
        }
      : null,
    validations: issue.validations.map((v) => ({
      ...v,
      severity: (v.severity === 'WARNING' ? 'WARNING' : 'BLOCKER') as 'BLOCKER' | 'WARNING',
      createdAt: v.createdAt.toISOString(),
    })),
    actions: issue.actions.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
    })),
  }));

  const total = issues.length;
  const ready = issues.filter((i) => i.gateStatus === 'READY').length;
  const pendingApproval = issues.filter((i) => i.gateStatus === 'PENDING_APPROVAL').length;
  const needsFix = issues.filter((i) => i.gateStatus === 'NEEDS_FIX').length;
  const avgScore =
    total > 0 ? Math.round(issues.reduce((acc, item) => acc + item.gateScore, 0) / total) : 0;

  return {
    issues,
    rules: rawRules.map((r) => ({
      ...r,
      severity: (r.severity === 'WARNING' ? 'WARNING' : 'BLOCKER') as 'BLOCKER' | 'WARNING',
      updatedAt: r.updatedAt.toISOString(),
    })),
    summary: {
      total,
      ready,
      pendingApproval,
      needsFix,
      avgScore,
    },
    lastSync: rawLastSync
      ? {
          ...rawLastSync,
          createdAt: rawLastSync.createdAt.toISOString(),
        }
      : null,
    integration: getIntegrationStatusSummary(),
  };
}
