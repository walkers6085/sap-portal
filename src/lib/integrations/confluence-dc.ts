import type {
  ApprovalProvider,
  ApproverDTO,
  ConfluenceApprovalDTO,
  ConfluenceClient,
  ConfluenceDocumentResult,
  ConfluencePageDTO,
} from './types';

/**
 * Извлекает pageId или spaceKey+title из разных форматов URL Confluence Data Center / Server:
 * - https://confluence.company.local/pages/viewpage.action?pageId=123456
 * - https://confluence.company.local/pages/123456/SAP+Tech+Spec
 * - https://confluence.company.local/spaces/SAP/pages/123456/Tech+Spec
 * - https://confluence.company.local/display/SAP/FI-001+Technical+Spec
 */
export function parseConfluenceUrl(rawUrl: string): {
  pageId?: string;
  spaceKey?: string;
  title?: string;
} | null {
  try {
    const url = new URL(rawUrl.trim());
    const pageIdParam = url.searchParams.get('pageId');
    if (pageIdParam && /^\d+$/.test(pageIdParam)) {
      return { pageId: pageIdParam };
    }

    const pagesMatch = url.pathname.match(/\/pages\/(\d+)(?:\/|$)/);
    if (pagesMatch) {
      return { pageId: pagesMatch[1] };
    }

    const displayMatch = url.pathname.match(/\/display\/([^/]+)\/(.+)$/);
    if (displayMatch) {
      return {
        spaceKey: decodeURIComponent(displayMatch[1]),
        title: decodeURIComponent(displayMatch[2].replace(/\+/g, ' ')),
      };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Извлекает заголовки разделов (h1-h3) из HTML/Storage формата Confluence.
 */
export function extractSectionsFromStorage(storageHtml: string): string[] {
  const sections: string[] = [];
  const regex = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(storageHtml)) !== null) {
    const clean = match[1].replace(/<[^>]+>/g, '').trim();
    if (clean) {
      sections.push(clean);
    }
  }
  return sections;
}

export class ConfluenceDCClient implements ConfluenceClient {
  readonly mode = 'live' as const;
  readonly provider: ApprovalProvider;
  private readonly baseUrl: string;
  private readonly pat: string;
  private readonly approvalLabel: string;

  constructor(config?: {
    baseUrl?: string;
    pat?: string;
    provider?: ApprovalProvider;
    approvalLabel?: string;
  }) {
    this.baseUrl = (config?.baseUrl ?? process.env.CONFLUENCE_BASE_URL ?? '').replace(/\/+$/, '');
    this.pat = config?.pat ?? process.env.CONFLUENCE_PAT ?? '';
    this.provider =
      config?.provider ??
      ((process.env.CONFLUENCE_APPROVAL_PROVIDER as ApprovalProvider) || 'comala');
    this.approvalLabel =
      config?.approvalLabel ?? process.env.CONFLUENCE_APPROVAL_LABEL ?? 'approved-by-lead';
  }

  private async request<T>(path: string): Promise<T> {
    if (!this.baseUrl || !this.pat) {
      throw new Error('CONFLUENCE_BASE_URL или CONFLUENCE_PAT не заданы в .env');
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        Authorization: `Bearer ${this.pat}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Confluence API ${res.status} (${path}): ${text.slice(0, 200)}`);
    }

    return (await res.json()) as T;
  }

  async getDocumentWithApproval(confluenceUrl: string): Promise<ConfluenceDocumentResult | null> {
    const parsed = parseConfluenceUrl(confluenceUrl);
    if (!parsed) return null;

    let pageData: {
      id: string;
      title: string;
      space?: { key?: string };
      version?: { number?: number; by?: { displayName?: string } };
      history?: { createdBy?: { displayName?: string } };
      body?: { storage?: { value?: string } };
      _links?: { webui?: string };
    } | null = null;

    if (parsed.pageId) {
      pageData = await this.request(
        `/rest/api/content/${parsed.pageId}?expand=version,space,history,body.storage`
      );
    } else if (parsed.spaceKey && parsed.title) {
      const query = new URLSearchParams({
        spaceKey: parsed.spaceKey,
        title: parsed.title,
        expand: 'version,space,history,body.storage',
      });
      const search = await this.request<{ results?: (typeof pageData)[] }>(
        `/rest/api/content?${query.toString()}`
      );
      pageData = search.results?.[0] ?? null;
    }

    if (!pageData) return null;

    const currentVersion = pageData.version?.number ?? 1;
    const storageValue = pageData.body?.storage?.value ?? '';
    const page: ConfluencePageDTO = {
      pageId: String(pageData.id),
      title: pageData.title,
      spaceKey: pageData.space?.key ?? parsed.spaceKey ?? 'SAP',
      pageUrl: pageData._links?.webui ? `${this.baseUrl}${pageData._links.webui}` : confluenceUrl,
      authorName: pageData.history?.createdBy?.displayName ?? pageData.version?.by?.displayName ?? null,
      currentVersion,
      sections: extractSectionsFromStorage(storageValue),
    };

    const approval = await this.fetchApproval(page.pageId, currentVersion);
    return { page, approval };
  }

  private async fetchApproval(pageId: string, currentVersion: number): Promise<ConfluenceApprovalDTO> {
    if (this.provider === 'comala') {
      return this.fetchComalaApproval(pageId, currentVersion);
    }
    if (this.provider === 'page-approval') {
      return this.fetchPageApprovalPlugin(pageId, currentVersion);
    }
    return this.fetchLabelApproval(pageId, currentVersion);
  }

  /**
   * Comala Document Management REST API (Data Center / Server)
   * GET /rest/cw/1/content/{pageId}/status
   * GET /rest/cw/1/content/{pageId}/approvals
   */
  private async fetchComalaApproval(
    pageId: string,
    currentVersion: number
  ): Promise<ConfluenceApprovalDTO> {
    try {
      const statusData = await this.request<{
        state?: { name?: string; final?: boolean };
        publishedVersion?: number;
      }>(`/rest/cw/1/content/${pageId}/status`);

      const approvalsData = await this.request<{
        approvals?: Array<{
          name?: string;
          approvers?: Array<{
            user?: { displayName?: string; username?: string };
            approved?: boolean;
            rejected?: boolean;
            date?: string;
            comment?: string;
          }>;
        }>;
      }>(`/rest/cw/1/content/${pageId}/approvals`).catch(() => ({ approvals: [] }));

      const stateName = statusData.state?.name ?? 'Unknown';
      const normalizedLower = stateName.toLowerCase();
      let workflowState: ConfluenceApprovalDTO['workflowState'] = 'Unknown';
      if (statusData.state?.final || normalizedLower.includes('approved') || normalizedLower.includes('published')) {
        workflowState = 'Approved';
      } else if (normalizedLower.includes('reject')) {
        workflowState = 'Rejected';
      } else if (normalizedLower.includes('review') || normalizedLower.includes('progress') || normalizedLower.includes('approval')) {
        workflowState = 'In Progress';
      } else if (normalizedLower.includes('draft')) {
        workflowState = 'Draft';
      }

      const approvers: ApproverDTO[] = [];
      for (const group of approvalsData.approvals ?? []) {
        for (const a of group.approvers ?? []) {
          approvers.push({
            name: a.user?.displayName ?? a.user?.username ?? 'Руководитель',
            role: group.name ?? 'Согласующий',
            status: a.approved ? 'APPROVED' : a.rejected ? 'REJECTED' : 'PENDING',
            decidedAt: a.date ?? null,
            comment: a.comment,
          });
        }
      }

      const approvedVersion =
        workflowState === 'Approved' ? (statusData.publishedVersion ?? currentVersion) : statusData.publishedVersion ?? null;

      return {
        pageId,
        workflowState,
        isApproved: workflowState === 'Approved',
        approvedVersion,
        provider: 'comala',
        approvers,
      };
    } catch {
      return {
        pageId,
        workflowState: 'Unknown',
        isApproved: false,
        approvedVersion: null,
        provider: 'comala',
        approvers: [],
      };
    }
  }

  /**
   * Approvals for Confluence / Page Approval (через Content Properties)
   */
  private async fetchPageApprovalPlugin(
    pageId: string,
    currentVersion: number
  ): Promise<ConfluenceApprovalDTO> {
    try {
      const props = await this.request<{
        results?: Array<{ key: string; value?: Record<string, unknown> }>;
      }>(`/rest/api/content/${pageId}/property`);

      const approvalProp = props.results?.find(
        (p) => p.key.toLowerCase().includes('approval') || p.key.toLowerCase().includes('signoff')
      );
      const val = approvalProp?.value ?? {};
      const rawStatus = String(val.status ?? val.state ?? 'Unknown');
      const isApproved = rawStatus.toLowerCase() === 'approved';
      const approvedVersion =
        typeof val.version === 'number' ? val.version : isApproved ? currentVersion : null;

      return {
        pageId,
        workflowState: isApproved ? 'Approved' : rawStatus.toLowerCase().includes('reject') ? 'Rejected' : 'In Progress',
        isApproved,
        approvedVersion,
        provider: 'page-approval',
        approvers: [],
      };
    } catch {
      return {
        pageId,
        workflowState: 'Unknown',
        isApproved: false,
        approvedVersion: null,
        provider: 'page-approval',
        approvers: [],
      };
    }
  }

  /**
   * Резервный провайдер по меткам Confluence (labels)
   */
  private async fetchLabelApproval(
    pageId: string,
    currentVersion: number
  ): Promise<ConfluenceApprovalDTO> {
    try {
      const data = await this.request<{ results?: Array<{ name: string }> }>(
        `/rest/api/content/${pageId}/label`
      );
      const labels = (data.results ?? []).map((l) => l.name.toLowerCase());
      const isApproved = labels.includes(this.approvalLabel.toLowerCase());
      return {
        pageId,
        workflowState: isApproved ? 'Approved' : 'In Progress',
        isApproved,
        approvedVersion: isApproved ? currentVersion : null,
        provider: 'label',
        approvers: isApproved
          ? [{ name: `Метка: ${this.approvalLabel}`, role: 'Confluence Label', status: 'APPROVED', decidedAt: null }]
          : [],
      };
    } catch {
      return {
        pageId,
        workflowState: 'Unknown',
        isApproved: false,
        approvedVersion: null,
        provider: 'label',
        approvers: [],
      };
    }
  }
}
