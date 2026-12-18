import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { syncIssues } from '@/lib/quality-gate/sync-service';

const SyncRequestSchema = z
  .object({
    jql: z.string().trim().max(500).optional(),
  })
  .optional();

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json().catch(() => undefined);
    const parsed = SyncRequestSchema.safeParse(rawBody);
    const jql = parsed.success ? parsed.data?.jql : undefined;

    const result = await syncIssues(jql);
    return NextResponse.json(result, { status: result.status === 'SUCCESS' ? 200 : 502 });
  } catch (err) {
    return NextResponse.json(
      { status: 'ERROR', message: err instanceof Error ? err.message : 'Ошибка синхронизации' },
      { status: 500 }
    );
  }
}
