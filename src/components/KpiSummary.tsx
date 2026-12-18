'use client';

import { AlertTriangle, CheckCircle2, Clock3, Layers } from 'lucide-react';
import type { DashboardSummary } from './types';

export function KpiSummary({ summary }: { summary: DashboardSummary }) {
  const cards = [
    {
      label: 'Всего задач на Gate',
      value: summary.total,
      hint: `Средний индекс: ${summary.avgScore}%`,
      icon: Layers,
      accent: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Готовы к разработке',
      value: summary.ready,
      hint: 'Все BLOCKER-правила пройдены',
      icon: CheckCircle2,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      label: 'Ждут согласования',
      value: summary.pendingApproval,
      hint: 'Ожидается подпись в Confluence',
      icon: Clock3,
      accent: 'text-amber-700 bg-amber-50 border-amber-200',
    },
    {
      label: 'Требуют доработки',
      value: summary.needsFix,
      hint: 'Отсутствуют спека, разделы или связи',
      icon: AlertTriangle,
      accent: 'text-rose-700 bg-rose-50 border-rose-200',
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </div>
              <div className={`rounded-lg border border-transparent p-2 ${card.accent}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500">{card.hint}</p>
          </div>
        );
      })}
    </section>
  );
}
