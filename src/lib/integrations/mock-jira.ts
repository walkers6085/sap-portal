import { getMockStore } from './mock-data';
import type { JiraClient, JiraIssueDTO } from './types';

export class MockJiraClient implements JiraClient {
  readonly mode = 'mock' as const;

  async fetchIssues(): Promise<JiraIssueDTO[]> {
    const store = getMockStore();
    return Array.from(store.issues.values()).map((issue) => ({ ...issue }));
  }

  async fetchIssue(jiraKey: string): Promise<JiraIssueDTO | null> {
    const store = getMockStore();
    const issue = store.issues.get(jiraKey.toUpperCase());
    return issue ? { ...issue } : null;
  }

  async transitionIssue(
    jiraKey: string,
    transitionName: string
  ): Promise<{ ok: boolean; newStatus: string; message: string }> {
    const store = getMockStore();
    const key = jiraKey.toUpperCase();
    const issue = store.issues.get(key);
    if (!issue) {
      return {
        ok: false,
        newStatus: '',
        message: `Задача ${key} не найдена в mock Jira`,
      };
    }

    const nextStatus = transitionName.trim() || 'Ready for Development';
    issue.status = nextStatus;
    issue.jiraUpdatedAt = new Date().toISOString();
    store.issues.set(key, issue);

    return {
      ok: true,
      newStatus: nextStatus,
      message: `[MOCK] Задача ${key} переведена в статус «${nextStatus}»`,
    };
  }

  async addComment(jiraKey: string, commentBody: string): Promise<{ ok: boolean; message: string }> {
    const store = getMockStore();
    const key = jiraKey.toUpperCase();
    const issue = store.issues.get(key);
    if (!issue) {
      return {
        ok: false,
        message: `Задача ${key} не найдена в mock Jira`,
      };
    }

    const existing = store.comments.get(key) ?? [];
    existing.push({ body: commentBody, createdAt: new Date().toISOString() });
    store.comments.set(key, existing);

    return {
      ok: true,
      message: `[MOCK] Комментарий с отчётом Quality Gate добавлен в ${key}`,
    };
  }
}
