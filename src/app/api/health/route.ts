import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getIntegrationStatusSummary } from '@/lib/integrations';
import { ensureDefaultRules } from '@/lib/quality-gate/sync-service';

export async function GET() {
  try {
    await ensureDefaultRules();
    const [issuesCount, rulesCount] = await Promise.all([
      prisma.sapIssue.count(),
      prisma.gateRuleConfig.count(),
    ]);

    return NextResponse.json({
      ok: true,
      timestamp: new Date().toISOString(),
      db: 'connected',
      issuesCount,
      rulesCount,
      integration: getIntegrationStatusSummary(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Health check failed',
      },
      { status: 500 }
    );
  }
}
