import { Suspense } from 'react';
import { connection } from 'next/server';
import { PortalDashboard } from '@/components/PortalDashboard';
import { getPortalSnapshot } from '@/lib/quality-gate/sync-service';

async function PortalContent() {
  await connection();
  const snapshot = await getPortalSnapshot();
  return <PortalDashboard initialData={snapshot} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Загрузка SAP Quality Gate Portal...
        </div>
      }
    >
      <PortalContent />
    </Suspense>
  );
}
