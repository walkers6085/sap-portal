import { NextResponse } from 'next/server';
import { getPortalSnapshot } from '@/lib/quality-gate/sync-service';

export async function GET() {
  try {
    const snapshot = await getPortalSnapshot();
    return NextResponse.json(snapshot);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка загрузки задач' },
      { status: 500 }
    );
  }
}
