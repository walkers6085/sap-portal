'use client';

import { useCallback, useMemo, useState } from 'react';
import { IssueInspector } from './IssueInspectorDrawer';
import { IssuesTable } from './IssuesTable';
import { KpiSummary } from './KpiSummary';
import { PortalHeader } from './PortalHeader';
import { RulesPanel } from './RulesPanel';
import type {
  DashboardSummary,
  GateRuleItem,
  GateStatus,
  IntegrationSummary,
  RuleSeverity,
  SapIssueItem,
  SyncLogItem,
} from './types';

export interface PortalSnapshotData {
  issues: SapIssueItem[];
  rules: GateRuleItem[];
  summary: DashboardSummary;
  integration: IntegrationSummary;
  lastSync: SyncLogItem | null;
}

export function PortalDashboard({ initialData }: { initialData: PortalSnapshotData }) {
  const [activeTab, setActiveTab] = useState<'issues' | 'rules'>('issues');
  const [issues, setIssues] = useState<SapIssueItem[]>(initialData.issues);
  const [rules, setRules] = useState<GateRuleItem[]>(initialData.rules);
  const [summary, setSummary] = useState<DashboardSummary>(initialData.summary);
  const [integration, setIntegration] = useState<IntegrationSummary>(initialData.integration);
  const [lastSync, setLastSync] = useState<SyncLogItem | null>(initialData.lastSync);
  const [selectedKey, setSelectedKey] = useState<string | null>(
    initialData.issues[0]?.jiraKey ?? null
  );

  const [syncing, setSyncing] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [updatingRuleCode, setUpdatingRuleCode] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<GateStatus | 'ALL'>('ALL');
  const [moduleFilter, setModuleFilter] = useState('ALL');

  const refreshData = useCallback(async () => {
    const res = await fetch('/api/issues', { cache: 'no-store' });
    if (!res.ok) throw new Error('Не удалось обновить данные портала');

    const data = (await res.json()) as PortalSnapshotData;
    setIssues(data.issues);
    setRules(data.rules);
    setSummary(data.summary);
    setIntegration(data.integration);
    setLastSync(data.lastSync);

    setSelectedKey((prev) => {
      if (prev && data.issues.some((i) => i.jiraKey === prev)) {
        return prev;
      }
      return data.issues[0]?.jiraKey ?? null;
    });
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setBanner(null);
    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Ошибка синхронизации');
      }
      setBanner({ type: 'ok', text: data.message });
      await refreshData();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Ошибка синхронизации',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleIssueAction = async (
    jiraKey: string,
    action: 'RECHECK' | 'ADVANCE_JIRA' | 'COMMENT_JIRA' | 'MOCK_APPROVE'
  ) => {
    setBusyAction(action);
    setBanner(null);
    try {
      const res = await fetch(`/api/issues/${encodeURIComponent(jiraKey)}/actions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось выполнить действие');
      }
      setBanner({ type: 'ok', text: data.message });
      await refreshData();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Ошибка выполнения действия',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateRule = async (
    code: string,
    patch: { enabled?: boolean; severity?: RuleSeverity }
  ) => {
    setUpdatingRuleCode(code);
    setBanner(null);
    try {
      const res = await fetch('/api/rules', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка обновления правила');
      }
      setBanner({
        type: 'ok',
        text: `Правило ${code} обновлено, пересчитано задач: ${data.recheckedCount}`,
      });
      await refreshData();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Ошибка обновления правила',
      });
    } finally {
      setUpdatingRuleCode(null);
    }
  };

  const modules = useMemo(() => {
    const set = new Set<string>();
    for (const i of issues) {
      if (i.sapModule) set.add(i.sapModule);
    }
    return Array.from(set).sort();
  }, [issues]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return issues.filter((issue) => {
      if (statusFilter !== 'ALL' && issue.gateStatus !== statusFilter) return false;
      if (moduleFilter === 'NONE' && issue.sapModule) return false;
      if (moduleFilter !== 'ALL' && moduleFilter !== 'NONE' && issue.sapModule !== moduleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        issue.jiraKey.toLowerCase().includes(q) ||
        issue.summary.toLowerCase().includes(q) ||
        (issue.epicKey ?? '').toLowerCase().includes(q) ||
        (issue.assigneeName ?? '').toLowerCase().includes(q) ||
        (issue.sapModule ?? '').toLowerCase().includes(q)
      );
    });
  }, [issues, searchQuery, statusFilter, moduleFilter]);

  const selectedIssue = useMemo(
    () => issues.find((i) => i.jiraKey === selectedKey) ?? null,
    [issues, selectedKey]
  );

  return (
    <div className="min-h-screen flex-1 bg-slate-50">
      <PortalHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        integration={integration}
        lastSync={lastSync}
        syncing={syncing}
        onSync={handleSync}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {banner && (
          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
              banner.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="ml-4 text-xs font-semibold opacity-70 hover:opacity-100"
            >
              Закрыть
            </button>
          </div>
        )}

        <KpiSummary summary={summary} />

        {activeTab === 'rules' ? (
          <RulesPanel
            rules={rules}
            updatingCode={updatingRuleCode}
            onUpdateRule={handleUpdateRule}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <IssuesTable
                issues={filteredIssues}
                selectedKey={selectedKey}
                onSelect={(issue) => setSelectedKey(issue.jiraKey)}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                moduleFilter={moduleFilter}
                onModuleFilterChange={setModuleFilter}
                modules={modules}
              />
            </div>
            <div className="lg:col-span-5">
              <IssueInspector
                issue={selectedIssue}
                integration={integration}
                busyAction={busyAction}
                onAction={handleIssueAction}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
