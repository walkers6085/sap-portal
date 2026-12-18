'use client';

import { CheckCircle2, Clock3, FileWarning, Search, XCircle } from 'lucide-react';
import type { GateStatus, SapIssueItem } from './types';

interface IssuesTableProps {
  issues: SapIssueItem[];
  selectedKey: string | null;
  onSelect: (issue: SapIssueItem) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: GateStatus | 'ALL';
  onStatusFilterChange: (s: GateStatus | 'ALL') => void;
  moduleFilter: string;
  onModuleFilterChange: (m: string) => void;
  modules: string[];
}

export function GateStatusBadge({ status }: { status: GateStatus }) {
  if (status === 'READY') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        READY
      </span>
    );
  }
  if (status === 'PENDING_APPROVAL') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
        <Clock3 className="h-3.5 w-3.5 text-amber-600" />
        На согласовании
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-800">
      <XCircle className="h-3.5 w-3.5 text-rose-600" />
      Нужны правки
    </span>
  );
}

export function IssuesTable({
  issues,
  selectedKey,
  onSelect,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  moduleFilter,
  onModuleFilterChange,
  modules,
}: IssuesTableProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Поиск по ключу (SAP-101), названию, Epic или исполнителю..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as GateStatus | 'ALL')}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
          >
            <option value="ALL">Все статусы Gate</option>
            <option value="READY">READY к разработке</option>
            <option value="PENDING_APPROVAL">Ожидают согласования</option>
            <option value="NEEDS_FIX">Требуют доработки</option>
          </select>

          <select
            value={moduleFilter}
            onChange={(e) => onModuleFilterChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
          >
            <option value="ALL">Все SAP-модули</option>
            {modules.map((mod) => (
              <option key={mod} value={mod}>
                {mod}
              </option>
            ))}
            <option value="NONE">Без модуля</option>
          </select>
        </div>
      </div>

      {issues.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 text-center">
          <FileWarning className="h-9 w-9 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">Задачи не найдены</p>
          <p className="mt-1 text-xs text-slate-500">
            Измените фильтры или запустите синхронизацию с Jira.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Задача / SAP-модуль</th>
                <th className="px-4 py-3">Связи &amp; Jira</th>
                <th className="px-4 py-3">Confluence Spec</th>
                <th className="px-4 py-3">Quality Gate</th>
                <th className="px-4 py-3 text-right">Оценка</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {issues.map((issue) => {
                const isSelected = issue.jiraKey === selectedKey;
                const approval = issue.confluenceApproval;
                const outdated =
                  approval &&
                  approval.isApproved &&
                  approval.approvedVersion !== null &&
                  approval.approvedVersion < approval.currentVersion;

                return (
                  <tr
                    key={issue.id}
                    onClick={() => onSelect(issue)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          {issue.jiraKey}
                        </span>
                        {issue.sapModule ? (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                            {issue.sapModule}
                          </span>
                        ) : (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500">
                            Без модуля
                          </span>
                        )}
                        <span className="text-xs text-slate-400">{issue.issueType}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 max-w-md font-medium text-slate-800">
                        {issue.summary}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Исполнитель: {issue.assigneeName ?? 'Не назначен'}
                        {issue.storyPoints ? ` • ${issue.storyPoints} SP` : ' • Без SP'}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top text-xs">
                      <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                        {issue.status}
                      </span>
                      <div className="mt-1.5 text-slate-500">
                        {issue.epicKey ? (
                          <span>Epic: {issue.epicKey}</span>
                        ) : issue.storyKey ? (
                          <span>Story: {issue.storyKey}</span>
                        ) : (
                          <span className="text-rose-600">Нет Epic/Story</span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top text-xs">
                      {approval ? (
                        <div>
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 font-medium ${
                              approval.workflowState === 'Approved' && !outdated
                                ? 'bg-emerald-50 text-emerald-700'
                                : approval.workflowState === 'Rejected'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {approval.workflowState}
                            {outdated ? ' (устарела)' : ''}
                          </span>
                          <p className="mt-1 text-slate-500">
                            v{approval.currentVersion}
                            {approval.approvedVersion !== null
                              ? ` (согл. v${approval.approvedVersion})`
                              : ''}
                          </p>
                        </div>
                      ) : (
                        <span className="text-rose-600">Спека не привязана</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <GateStatusBadge status={issue.gateStatus} />
                      <p className="mt-1 text-xs text-slate-500">
                        {issue.passedRules} из {issue.totalRules} правил
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <span className="font-mono text-sm font-semibold text-slate-900">
                        {issue.gateScore}%
                      </span>
                      <div className="ml-auto mt-1.5 h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${
                            issue.gateScore >= 85
                              ? 'bg-emerald-500'
                              : issue.gateScore >= 60
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                          }`}
                          style={{ width: `${issue.gateScore}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
