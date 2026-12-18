'use client';

import {
  ArrowRightCircle,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  MessageSquarePlus,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { GateStatusBadge } from './IssuesTable';
import type { ApproverItem, IntegrationSummary, SapIssueItem } from './types';

interface IssueInspectorProps {
  issue: SapIssueItem | null;
  integration: IntegrationSummary | null;
  busyAction: string | null;
  onAction: (
    jiraKey: string,
    action: 'RECHECK' | 'ADVANCE_JIRA' | 'COMMENT_JIRA' | 'MOCK_APPROVE'
  ) => void;
}

function safeParseArray<T>(raw: string): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function IssueInspector({
  issue,
  integration,
  busyAction,
  onAction,
}: IssueInspectorProps) {
  if (!issue) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
        <FileCheck2 className="h-10 w-10 text-slate-300" />
        <p className="mt-3 text-sm font-medium text-slate-700">
          Выберите задачу из списка слева
        </p>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          Здесь отобразится детальный чек-лист Quality Gate, статус согласования в
          Confluence и действия над задачей Jira.
        </p>
      </div>
    );
  }

  const approval = issue.confluenceApproval;
  const approvers = approval ? safeParseArray<ApproverItem>(approval.approversJson) : [];
  const sections = approval ? safeParseArray<string>(approval.sectionsJson) : [];
  const isMock = !integration || integration.mode === 'mock';
  const readyTransitionName = integration?.readyTransitionName || 'Ready for Development';
  const alreadyInReadyStatus =
    issue.status.toLowerCase() === readyTransitionName.toLowerCase();
  const canAdvance = issue.gateStatus === 'READY' && !alreadyInReadyStatus;
  const canMockApprove =
    isMock &&
    Boolean(approval) &&
    (!approval?.isApproved ||
      (approval.approvedVersion !== null &&
        approval.approvedVersion < approval.currentVersion));

  return (
    <aside className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      {/* Header */}
      <div className="border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold text-slate-900">
              {issue.jiraKey}
            </span>
            <GateStatusBadge status={issue.gateStatus} />
          </div>
          <div className="flex items-center gap-2 text-xs">
            <a
              href={issue.jiraUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 font-medium text-slate-700 hover:bg-slate-50"
            >
              Jira <ExternalLink className="h-3 w-3" />
            </a>
            {issue.confluenceUrl && (
              <a
                href={issue.confluenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 font-medium text-slate-700 hover:bg-slate-50"
              >
                Confluence <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        <h2 className="mt-2.5 text-base font-semibold leading-snug text-slate-900">
          {issue.summary}
        </h2>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
            <span className="text-slate-400">Статус Jira:</span>{' '}
            <span className="font-medium text-slate-800">{issue.status}</span>
          </div>
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
            <span className="text-slate-400">Модуль:</span>{' '}
            <span className="font-medium text-slate-800">
              {issue.sapModule ?? 'Не указан'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
            <span className="text-slate-400">Epic / Story:</span>{' '}
            <span className="font-medium text-slate-800">
              {issue.epicKey || issue.storyKey || 'Отсутствует'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
            <span className="text-slate-400">Оценка:</span>{' '}
            <span className="font-medium text-slate-800">
              {issue.storyPoints ? `${issue.storyPoints} SP` : 'Не оценена'}
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={!canAdvance || busyAction !== null}
          onClick={() => onAction(issue.jiraKey, 'ADVANCE_JIRA')}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          <ArrowRightCircle className="h-4 w-4" />
          {alreadyInReadyStatus
            ? `Уже в статусе «${readyTransitionName}»`
            : busyAction === 'ADVANCE_JIRA'
              ? 'Перевод статуса...'
              : `Перевести в «${readyTransitionName}»`}
        </button>

        {!canAdvance && !alreadyInReadyStatus && (
          <p className="text-[11px] text-rose-600">
            Передача в разработку заблокирована, пока не пройдены все BLOCKER-правила.
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => onAction(issue.jiraKey, 'COMMENT_JIRA')}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            {busyAction === 'COMMENT_JIRA' ? 'Отправка...' : 'Отчёт в Jira'}
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => onAction(issue.jiraKey, 'RECHECK')}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busyAction === 'RECHECK' ? 'animate-spin' : ''}`} />
            Перепроверить
          </button>
        </div>

        {canMockApprove && (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => onAction(issue.jiraKey, 'MOCK_APPROVE')}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60"
          >
            <UserCheck className="h-3.5 w-3.5" />
            {busyAction === 'MOCK_APPROVE'
              ? 'Согласование...'
              : 'Согласовать техспеку (Mock Lead)'}
          </button>
        )}
      </div>

      {/* Quality Gate Rules Breakdown */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Чек-лист Quality Gate ({issue.passedRules}/{issue.totalRules})
          </h3>
          <span className="font-mono text-xs font-semibold text-slate-700">
            {issue.gateScore}%
          </span>
        </div>
        <div className="space-y-2">
          {issue.validations.map((v) => (
            <div
              key={v.id}
              className={`rounded-lg border p-2.5 text-xs ${
                v.passed
                  ? 'border-slate-200 bg-slate-50/60'
                  : v.severity === 'BLOCKER'
                    ? 'border-rose-200 bg-rose-50/60'
                    : 'border-amber-200 bg-amber-50/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 font-medium text-slate-900">
                  {v.passed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : v.severity === 'BLOCKER' ? (
                    <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  )}
                  <span>{v.ruleTitle}</span>
                </div>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    v.severity === 'BLOCKER'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {v.severity}
                </span>
              </div>
              <p className="mt-1 pl-5 text-slate-600">{v.message}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Confluence Approval Details */}
      {approval && (
        <div className="border-t border-slate-100 pt-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Confluence Техспека
          </h3>
          <p className="mt-1.5 text-xs font-medium text-slate-800">{approval.title}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Версия: v{approval.currentVersion} • Согласована:{' '}
            {approval.approvedVersion !== null ? `v${approval.approvedVersion}` : 'нет'} •
            Провайдер: {approval.provider}
          </p>

          {approvers.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {approvers.map((ap, idx) => (
                <div
                  key={`${ap.name}-${idx}`}
                  className="rounded-md bg-slate-50 px-2.5 py-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800">{ap.name}</span>
                    <span
                      className={`font-semibold ${
                        ap.status === 'APPROVED'
                          ? 'text-emerald-700'
                          : ap.status === 'REJECTED'
                            ? 'text-rose-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {ap.status}
                    </span>
                  </div>
                  {ap.comment && <p className="mt-0.5 text-slate-500">{ap.comment}</p>}
                </div>
              ))}
            </div>
          )}

          {sections.length > 0 && (
            <div className="mt-2.5">
              <p className="text-[11px] font-medium text-slate-500">Разделы документа:</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5 text-xs text-slate-600">
                {sections.map((sec) => (
                  <li key={sec}>{sec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Action History */}
      {issue.actions.length > 0 && (
        <div className="border-t border-slate-100 pt-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            История действий
          </h3>
          <div className="mt-2 space-y-1.5">
            {issue.actions.slice(0, 5).map((act) => (
              <div key={act.id} className="text-xs text-slate-600">
                <span className="font-mono text-[11px] font-semibold text-slate-800">
                  {act.action}
                </span>{' '}
                — {act.details}
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
