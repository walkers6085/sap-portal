import { parseConfluenceUrl } from './confluence-dc';
import { getMockStore } from './mock-data';
import type { ConfluenceClient, ConfluenceDocumentResult } from './types';

export class MockConfluenceClient implements ConfluenceClient {
  readonly mode = 'mock' as const;
  readonly provider = 'mock' as const;

  async getDocumentWithApproval(confluenceUrl: string): Promise<ConfluenceDocumentResult | null> {
    const store = getMockStore();
    const direct = store.documentsByUrl.get(confluenceUrl.trim());
    if (direct) {
      return structuredClone(direct);
    }

    const parsed = parseConfluenceUrl(confluenceUrl);
    if (parsed?.pageId) {
      const byId = store.documentsByPageId.get(parsed.pageId);
      if (byId) {
        return structuredClone(byId);
      }
    }

    return null;
  }

  async mockApprove(pageId: string, approverName = 'Виктор Громов (SAP Lead)'): Promise<boolean> {
    const store = getMockStore();
    const doc = store.documentsByPageId.get(pageId);
    if (!doc) return false;

    const now = new Date().toISOString();
    doc.approval.workflowState = 'Approved';
    doc.approval.isApproved = true;
    doc.approval.approvedVersion = doc.page.currentVersion;

    const existingIdx = doc.approval.approvers.findIndex((a) =>
      a.name.toLowerCase().includes(approverName.split(' ')[0].toLowerCase())
    );
    if (existingIdx >= 0) {
      doc.approval.approvers[existingIdx] = {
        ...doc.approval.approvers[existingIdx],
        status: 'APPROVED',
        decidedAt: now,
        comment: 'Согласовано через SAP Quality Gate Portal',
      };
    } else {
      doc.approval.approvers.unshift({
        name: approverName,
        role: 'SAP Tech Lead',
        status: 'APPROVED',
        decidedAt: now,
        comment: 'Согласовано через SAP Quality Gate Portal',
      });
    }

    store.documentsByPageId.set(pageId, doc);
    store.documentsByUrl.set(doc.page.pageUrl, doc);
    return true;
  }
}
