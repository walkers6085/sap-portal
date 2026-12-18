export type IntegrationMode = 'mock' | 'live';
export type ApprovalProvider = 'comala' | 'page-approval' | 'label' | 'mock';
export type GateStatus = 'READY' | 'PENDING_APPROVAL' | 'NEEDS_FIX';
export type RuleSeverity = 'BLOCKER' | 'WARNING';

export interface JiraIssueDTO {
  jiraKey: string;
  summary: string;
  issueType: string;
  status: string;
  priority: string;
  assigneeName: string | null;
  assigneeKey: string | null;
  epicKey: string | null;
  epicName: string | null;
  storyKey: string | null;
  storySummary: string | null;
  sapModule: string | null;
  storyPoints: number | null;
  description: string | null;
  jiraUrl: string;
  confluenceUrl: string | null;
  jiraUpdatedAt: string | null;
}

export interface ApproverDTO {
  name: string;
  role: string;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  decidedAt: string | null;
  comment?: string;
}

export interface ConfluencePageDTO {
  pageId: string;
  title: string;
  spaceKey: string;
  pageUrl: string;
  authorName: string | null;
  currentVersion: number;
  sections: string[];
  bodyExcerpt?: string;
}

export interface ConfluenceApprovalDTO {
  pageId: string;
  workflowState: 'Approved' | 'In Progress' | 'Draft' | 'Rejected' | 'Unknown';
  isApproved: boolean;
  approvedVersion: number | null;
  provider: ApprovalProvider;
  approvers: ApproverDTO[];
}

export interface ConfluenceDocumentResult {
  page: ConfluencePageDTO;
  approval: ConfluenceApprovalDTO;
}

export interface JiraClient {
  readonly mode: IntegrationMode;
  fetchIssues(jql?: string): Promise<JiraIssueDTO[]>;
  fetchIssue(jiraKey: string): Promise<JiraIssueDTO | null>;
  transitionIssue(jiraKey: string, transitionName: string): Promise<{ ok: boolean; newStatus: string; message: string }>;
  addComment(jiraKey: string, commentBody: string): Promise<{ ok: boolean; message: string }>;
}

export interface ConfluenceClient {
  readonly mode: IntegrationMode;
  readonly provider: ApprovalProvider;
  getDocumentWithApproval(confluenceUrl: string): Promise<ConfluenceDocumentResult | null>;
  mockApprove?(pageId: string, approverName?: string): Promise<boolean>;
}
