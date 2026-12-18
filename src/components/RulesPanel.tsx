'use client';

import type { GateRuleItem, RuleSeverity } from './types';

interface RulesPanelProps {
  rules: GateRuleItem[];
  updatingCode: string | null;
  onUpdateRule: (
    code: string,
    patch: { enabled?: boolean; severity?: RuleSeverity }
  ) => void;
}

export function RulesPanel({ rules, updatingCode, onUpdateRule }: RulesPanelProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-200 p-4">
        <h2 className="text-base font-semibold text-slate-900">
          Конфигурация правил Quality Gate
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Любое изменение активности или строгости правила автоматически пересчитывает
          готовность всех загруженных задач.
        </p>
      </div>

      <div className="divide-y divide-slate-100">
        {rules.map((rule) => {
          const isUpdating = updatingCode === rule.code;
          return (
            <div
              key={rule.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div className="max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-500">
                    {rule.code}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">{rule.title}</h3>
                </div>
                <p className="mt-1 text-xs text-slate-600">{rule.description}</p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={rule.severity}
                  disabled={isUpdating}
                  onChange={(e) =>
                    onUpdateRule(rule.code, {
                      severity: e.target.value as RuleSeverity,
                    })
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-slate-400 focus:outline-none disabled:opacity-50"
                >
                  <option value="BLOCKER">BLOCKER</option>
                  <option value="WARNING">WARNING</option>
                </select>

                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() =>
                    onUpdateRule(rule.code, { enabled: !rule.enabled })
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                    rule.enabled
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {rule.enabled ? 'Включено' : 'Отключено'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
