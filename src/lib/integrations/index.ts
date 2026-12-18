import { ConfluenceDCClient } from './confluence-dc';
import { JiraDCClient } from './jira-dc';
import { MockConfluenceClient } from './mock-confluence';
import { MockJiraClient } from './mock-jira';
import type { ApprovalProvider, ConfluenceClient, IntegrationMode, JiraClient } from './types';

export function getIntegrationMode(): IntegrationMode {
  return process.env.INTEGRATION_MODE === 'live' ? 'live' : 'mock';
}

export function getReadyTransitionName(): string {
  return process.env.JIRA_READY_TRANSITION_NAME?.trim() || 'Ready for Development';
}

export function getIntegrationClients(): {
  mode: IntegrationMode;
  jira: JiraClient;
  confluence: ConfluenceClient;
} {
  const mode = getIntegrationMode();
  if (mode === 'live') {
    return {
      mode,
      jira: new JiraDCClient(),
      confluence: new ConfluenceDCClient(),
    };
  }
  return {
    mode,
    jira: new MockJiraClient(),
    confluence: new MockConfluenceClient(),
  };
}

export function getIntegrationStatusSummary(): {
  mode: IntegrationMode;
  jiraConfigured: boolean;
  confluenceConfigured: boolean;
  jiraBaseUrl: string;
  confluenceBaseUrl: string;
  approvalProvider: ApprovalProvider;
  readyTransitionName: string;
} {
  const mode = getIntegrationMode();
  const jiraBaseUrl = process.env.JIRA_BASE_URL ?? '';
  const confluenceBaseUrl = process.env.CONFLUENCE_BASE_URL ?? '';
  const jiraPatSet = Boolean(process.env.JIRA_PAT?.trim());
  const confluencePatSet = Boolean(process.env.CONFLUENCE_PAT?.trim());
  const approvalProvider =
    mode === 'mock'
      ? 'mock'
      : ((process.env.CONFLUENCE_APPROVAL_PROVIDER as ApprovalProvider) || 'comala');

  return {
    mode,
    jiraConfigured: Boolean(jiraBaseUrl && jiraPatSet),
    confluenceConfigured: Boolean(confluenceBaseUrl && confluencePatSet),
    jiraBaseUrl,
    confluenceBaseUrl,
    approvalProvider,
    readyTransitionName: getReadyTransitionName(),
  };
}
