import type { JiraClient, JiraIssueDTO } from './types';

interface JiraRawIssue {
  key: string;
  fields: Record<string, unknown>;
}

interface JiraRemoteLink {
  object?: {
    url?: string;
    title?: string;
  };
  application?: {
    type?: string;
    name?: string;
  };
}

function extractConfluenceUrlFromText(text: string | null, confluenceBaseUrl: string): string | null {
  if (!text) return null;
  const urlRegex = /https?:\/\/[^\s\]|<>"]+/gi;
  const matches = text.match(urlRegex) ?? [];
  const normalizedBase = confluenceBaseUrl.replace(/\/+$/, '').toLowerCase();

  for (const m of matches) {
    const lower = m.toLowerCase();
    if (
      (normalizedBase && lower.startsWith(normalizedBase)) ||
      lower.includes('confluence') ||
      lower.includes('viewpage.action?pageid=') ||
      /\/spaces\/[^/]+\/pages\/\d+/.test(lower)
    ) {
      return m.replace(/[),.;]+$/, '');
    }
  }
  return null;
}

export class JiraDCClient implements JiraClient {
  readonly mode = 'live' as const;
  private readonly baseUrl: string;
  private readonly pat: string;
  private readonly defaultJql: string;
  private readonly epicLinkField: string;
  private readonly storyPointsField: string;
  private readonly confluenceUrlField: string;
  private readonly confluenceBaseUrl: string;

  constructor(config?: {
    baseUrl?: string;
    pat?: string;
    defaultJql?: string;
    epicLinkField?: string;
    storyPointsField?: string;
    confluenceUrlField?: string;
    confluenceBaseUrl?: string;
  }) {
    this.baseUrl = (config?.baseUrl ?? process.env.JIRA_BASE_URL ?? '').replace(/\/+$/, '');
    this.pat = config?.pat ?? process.env.JIRA_PAT ?? '';
    this.defaultJql = config?.defaultJql ?? process.env.JIRA_JQL ?? 'project = SAP ORDER BY updated DESC';
    this.epicLinkField = config?.epicLinkField ?? process.env.JIRA_EPIC_LINK_FIELD ?? 'customfield_10014';
    this.storyPointsField = config?.storyPointsField ?? process.env.JIRA_STORY_POINTS_FIELD ?? 'customfield_10016';
    this.confluenceUrlField = config?.confluenceUrlField ?? process.env.JIRA_CONFLUENCE_URL_FIELD ?? '';
    this.confluenceBaseUrl = (config?.confluenceBaseUrl ?? process.env.CONFLUENCE_BASE_URL ?? '').replace(/\/+$/, '');
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    if (!this.baseUrl || !this.pat) {
      throw new Error('JIRA_BASE_URL или JIRA_PAT не заданы в .env');
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.pat}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Jira API ${res.status} (${path}): ${text.slice(0, 200)}`);
    }

    if (res.status === 204) {
      return {} as T;
    }

    return (await res.json()) as T;
  }

  private async fetchRemoteConfluenceUrl(jiraKey: string): Promise<string | null> {
    try {
      const links = await this.request<JiraRemoteLink[]>(`/rest/api/2/issue/${jiraKey}/remotelink`);
      for (const link of links) {
        const url = link.object?.url ?? '';
        const appType = (link.application?.type ?? '').toLowerCase();
        if (
          appType.includes('confluence') ||
          url.toLowerCase().includes('confluence') ||
          url.includes('viewpage.action?pageId=')
        ) {
          return url;
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  private async mapRawIssue(raw: JiraRawIssue): Promise<JiraIssueDTO> {
    const f = raw.fields;
    const issueTypeObj = f.issuetype as { name?: string } | undefined;
    const statusObj = f.status as { name?: string } | undefined;
    const priorityObj = f.priority as { name?: string } | undefined;
    const assigneeObj = f.assignee as { displayName?: string; name?: string; key?: string } | null | undefined;
    const components = (f.components as Array<{ name: string }> | undefined) ?? [];
    const description = typeof f.description === 'string' ? f.description : null;

    // Извлечение Epic Link
    const rawEpic = f[this.epicLinkField];
    const epicKey = typeof rawEpic === 'string' ? rawEpic : null;

    // Извлечение связанной Story (через parent или issuelinks)
    let storyKey: string | null = null;
    let storySummary: string | null = null;
    const parent = f.parent as { key?: string; fields?: { summary?: string; issuetype?: { name?: string } } } | undefined;
    if (parent?.key) {
      storyKey = parent.key;
      storySummary = parent.fields?.summary ?? null;
    } else {
      const issueLinks = (f.issuelinks as Array<{
        inwardIssue?: { key?: string; fields?: { summary?: string; issuetype?: { name?: string } } };
        outwardIssue?: { key?: string; fields?: { summary?: string; issuetype?: { name?: string } } };
      }> | undefined) ?? [];
      for (const link of issueLinks) {
        const linked = link.inwardIssue ?? link.outwardIssue;
        const linkedType = (linked?.fields?.issuetype?.name ?? '').toLowerCase();
        if (linked?.key && (linkedType.includes('story') || linkedType.includes('истор') || linkedType.includes('epic'))) {
          storyKey = linked.key;
          storySummary = linked.fields?.summary ?? null;
          break;
        }
      }
    }

    // Поиск ссылки на Confluence: 1) кастомное поле, 2) remote links, 3) описание задачи
    let confluenceUrl: string | null = null;
    if (this.confluenceUrlField && typeof f[this.confluenceUrlField] === 'string') {
      confluenceUrl = f[this.confluenceUrlField] as string;
    }
    if (!confluenceUrl) {
      confluenceUrl = await this.fetchRemoteConfluenceUrl(raw.key);
    }
    if (!confluenceUrl) {
      confluenceUrl = extractConfluenceUrlFromText(description, this.confluenceBaseUrl);
    }

    const rawPoints = f[this.storyPointsField];
    const storyPoints = typeof rawPoints === 'number' ? rawPoints : null;

    return {
      jiraKey: raw.key,
      summary: String(f.summary ?? ''),
      issueType: issueTypeObj?.name ?? 'Task',
      status: statusObj?.name ?? 'Open',
      priority: priorityObj?.name ?? 'Medium',
      assigneeName: assigneeObj?.displayName ?? null,
      assigneeKey: assigneeObj?.name ?? assigneeObj?.key ?? null,
      epicKey,
      epicName: epicKey, // при необходимости можно обогащать отдельным запросом
      storyKey,
      storySummary,
      sapModule: components[0]?.name ?? null,
      storyPoints,
      description,
      jiraUrl: `${this.baseUrl}/browse/${raw.key}`,
      confluenceUrl,
      jiraUpdatedAt: typeof f.updated === 'string' ? f.updated : null,
    };
  }

  async fetchIssues(jql?: string): Promise<JiraIssueDTO[]> {
    const query = new URLSearchParams({
      jql: jql ?? this.defaultJql,
      maxResults: '100',
    });
    const data = await this.request<{ issues?: JiraRawIssue[] }>(`/rest/api/2/search?${query.toString()}`);
    const issues = data.issues ?? [];
    return Promise.all(issues.map((item) => this.mapRawIssue(item)));
  }

  async fetchIssue(jiraKey: string): Promise<JiraIssueDTO | null> {
    try {
      const raw = await this.request<JiraRawIssue>(`/rest/api/2/issue/${jiraKey}`);
      return this.mapRawIssue(raw);
    } catch {
      return null;
    }
  }

  async transitionIssue(
    jiraKey: string,
    transitionName: string
  ): Promise<{ ok: boolean; newStatus: string; message: string }> {
    const data = await this.request<{
      transitions?: Array<{ id: string; name: string; to?: { name?: string } }>;
    }>(`/rest/api/2/issue/${jiraKey}/transitions`);

    const target = (data.transitions ?? []).find(
      (t) =>
        t.name.toLowerCase() === transitionName.toLowerCase() ||
        (t.to?.name ?? '').toLowerCase() === transitionName.toLowerCase()
    );

    if (!target) {
      return {
        ok: false,
        newStatus: '',
        message: `Переход «${transitionName}» недоступен для задачи ${jiraKey} в текущем статусе`,
      };
    }

    await this.request(`/rest/api/2/issue/${jiraKey}/transitions`, {
      method: 'POST',
      body: JSON.stringify({ transition: { id: target.id } }),
    });

    return {
      ok: true,
      newStatus: target.to?.name ?? target.name,
      message: `Задача ${jiraKey} переведена в статус «${target.to?.name ?? target.name}»`,
    };
  }

  async addComment(jiraKey: string, commentBody: string): Promise<{ ok: boolean; message: string }> {
    await this.request(`/rest/api/2/issue/${jiraKey}/comment`, {
      method: 'POST',
      body: JSON.stringify({ body: commentBody }),
    });
    return {
      ok: true,
      message: `Комментарий с отчётом Quality Gate добавлен в ${jiraKey}`,
    };
  }
}
