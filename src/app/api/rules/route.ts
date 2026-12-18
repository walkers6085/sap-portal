import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { ensureDefaultRules, recheckAllStoredIssues } from '@/lib/quality-gate/sync-service';

const UpdateRuleSchema = z.object({
  code: z.string().trim().min(1),
  enabled: z.boolean().optional(),
  severity: z.enum(['BLOCKER', 'WARNING']).optional(),
  configJson: z.string().optional(),
});

export async function GET() {
  try {
    await ensureDefaultRules();
    const rules = await prisma.gateRuleConfig.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    return NextResponse.json({ rules });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка загрузки правил' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await ensureDefaultRules();
    const json = await request.json().catch(() => null);
    const parsed = UpdateRuleSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Некорректные параметры правила', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { code, enabled, severity, configJson } = parsed.data;
    if (configJson !== undefined) {
      try {
        JSON.parse(configJson);
      } catch {
        return NextResponse.json({ error: 'configJson должен быть валидным JSON' }, { status: 400 });
      }
    }

    const existing = await prisma.gateRuleConfig.findUnique({ where: { code } });
    if (!existing) {
      return NextResponse.json({ error: `Правило ${code} не найдено` }, { status: 404 });
    }

    const updatedRule = await prisma.gateRuleConfig.update({
      where: { code },
      data: {
        ...(enabled !== undefined ? { enabled } : {}),
        ...(severity !== undefined ? { severity } : {}),
        ...(configJson !== undefined ? { configJson } : {}),
      },
    });

    const recheckedCount = await recheckAllStoredIssues();
    const rules = await prisma.gateRuleConfig.findMany({ orderBy: { sortOrder: 'asc' } });

    return NextResponse.json({
      ok: true,
      rule: updatedRule,
      rules,
      recheckedCount,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка обновления правила' },
      { status: 500 }
    );
  }
}
