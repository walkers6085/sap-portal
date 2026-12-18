import { beforeEach, describe, expect, it } from 'vitest';
import { MockConfluenceClient } from '../mock-confluence';
import { resetMockStore } from '../mock-data';
import { MockJiraClient } from '../mock-jira';

describe('Mock Jira & Confluence clients', () => {
  beforeEach(() => {
    resetMockStore();
  });

  it('fetches seeded SAP issues and supports transition and comment', async () => {
    const jira = new MockJiraClient();
    const issues = await jira.fetchIssues();
    expect(issues.length).toBeGreaterThanOrEqual(8);

    const transition = await jira.transitionIssue('SAP-101', 'Ready for Development');
    expect(transition.ok).toBe(true);
    expect(transition.newStatus).toBe('Ready for Development');

    const updated = await jira.fetchIssue('SAP-101');
    expect(updated?.status).toBe('Ready for Development');

    const comment = await jira.addComment('SAP-101', 'Gate OK');
    expect(comment.ok).toBe(true);
  });

  it('approves Confluence page in mock mode and updates approvedVersion', async () => {
    const confluence = new MockConfluenceClient();
    const before = await confluence.getDocumentWithApproval(
      'https://confluence.company.local/pages/viewpage.action?pageId=410102'
    );
    expect(before?.approval.isApproved).toBe(false);

    const ok = await confluence.mockApprove('410102', 'Test Lead');
    expect(ok).toBe(true);

    const after = await confluence.getDocumentWithApproval(
      'https://confluence.company.local/pages/viewpage.action?pageId=410102'
    );
    expect(after?.approval.isApproved).toBe(true);
    expect(after?.approval.approvedVersion).toBe(after?.page.currentVersion);
  });
});
