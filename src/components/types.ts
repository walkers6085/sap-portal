export type GateStatus = 'READY' | 'PENDING_APPROVAL' | 'NEEDS_FIX';
export type RuleSeverity = 'BLOCKER' | 'WARNING';

export interface ApproverItem {
  name: string;
  role: string;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  decidedAt: string | null;
  comment?: string;
}

export interface ConfluenceApprovalItem {
  id: string;
  pageId: string;
  title: string;
  spaceKey: string;
  pageUrl: string;
  authorName: string | null;
  currentVersion: number;
  approvedVersion: number | null;
  workflowState: string;
  isApproved: boolean;
  provider: string;
  approversJson: string;
  sectionsJson: string;
  checkedAt: string;
}

export interface ValidationResultItem {
  id: string;
  ruleCode: string;
  ruleTitle: string;
  severity: RuleSeverity;
  passed: boolean;
  message: string;
}

export interface ActionLogItem {
  id: string;
  action: string;
  actor: string;
  details: string;
  createdAt: string;
}

export interface SapIssueItem {
  id: string;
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
  confluencePageId: string | null;
  gateStatus: GateStatus;
  gateScore: number;
  passedRules: number;
  totalRules: number;
  jiraUpdatedAt: string | null;
  lastSyncedAt: string;
  confluenceApproval: ConfluenceApprovalItem | null;
  validations: ValidationResultItem[];
  actions: ActionLogItem[];
}

export interface GateRuleItem {
  id: string;
  code: string;
  title: string;
  description: string;
  enabled: boolean;
  severity: RuleSeverity;
  sortOrder: number;
  configJson: string;
  updatedAt: string;
}

export interface DashboardSummary {
  total: number;
  ready: number;
  pendingApproval: number;
  needsFix: number;
  avgScore: number;
}

export interface IntegrationSummary {
  mode: 'mock' | 'live';
  jiraConfigured: boolean;
  confluenceConfigured: boolean;
  jiraBaseUrl: string;
  confluenceBaseUrl: string;
  approvalProvider: string;
  readyTransitionName: string;
}

export interface SyncLogItem {
  id: string;
  mode: string;
  issuesCount: number;
  readyCount: number;
  status: string;
  message: string | null;
  createdAt: string;
}
