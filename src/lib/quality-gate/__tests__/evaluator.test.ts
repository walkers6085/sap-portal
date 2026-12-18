import { describe, expect, it } from 'vitest';
import type { ConfluenceDocumentResult, JiraIssueDTO } from '../../integrations/types';
import { buildJiraQualityReportComment, evaluateQualityGate } from '../evaluator';
import { DEFAULT_GATE_RULES } from '../rules';

const baseIssue: JiraIssueDTO = {
  jiraKey: 'SAP-200',
  summary: '[FI] Тестовая задача разработки',
  issueType: 'Story',
  status: 'Analysis',
  priority: 'High',
  assigneeName: 'Иван Иванов',
  assigneeKey: 'i.ivanov',
  epicKey: 'SAP-10',
  epicName: 'Treasury',
  storyKey: 'SAP-10',
  storySummary: 'Treasury',
  sapModule: 'FI',
  storyPoints: 5,
  description:
    'Подробное техническое описание доработки с указанием транзакций, BAdI и таблиц S/4HANA.',
  jiraUrl: 'https://jira.company.local/browse/SAP-200',
  confluenceUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=9001',
  jiraUpdatedAt: '2026-12-18T08:00:00.000Z',
};

const baseDoc: ConfluenceDocumentResult = {
  page: {
    pageId: '9001',
    title: 'TS-FI-200 Техспека',
    spaceKey: 'SAP',
    pageUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=9001',
    authorName: 'Иван Иванов',
    currentVersion: 3,
    sections: ['1. Цель', '2. Архитектура решения', '3. Тест-кейсы'],
  },
  approval: {
    pageId: '9001',
    workflowState: 'Approved',
    isApproved: true,
    approvedVersion: 3,
    provider: 'comala',
    approvers: [
      {
        name: 'Руководитель',
        role: 'SAP Lead',
        status: 'APPROVED',
        decidedAt: '2026-12-18T08:30:00.000Z',
      },
    ],
  },
};

describe('evaluateQualityGate', () => {
  it('returns READY and 100% when all rules pass', () => {
    const res = evaluateQualityGate(baseIssue, baseDoc, DEFAULT_GATE_RULES);
    expect(res.gateStatus).toBe('READY');
    expect(res.gateScore).toBe(100);
    expect(res.blockerFailures).toBe(0);
    expect(res.warningFailures).toBe(0);
    expect(res.passedRules).toBe(res.totalRules);
  });

  it('keeps READY when only WARNING rules fail', () => {
    const issueNoSp: JiraIssueDTO = {
      ...baseIssue,
      storyPoints: null,
      sapModule: null,
    };
    const res = evaluateQualityGate(issueNoSp, baseDoc, DEFAULT_GATE_RULES);
    expect(res.gateStatus).toBe('READY');
    expect(res.blockerFailures).toBe(0);
    expect(res.warningFailures).toBe(2);
    expect(res.gateScore).toBeLessThan(100);
  });

  it('returns PENDING_APPROVAL when only approval or version currency fails', () => {
    const outdatedDoc: ConfluenceDocumentResult = {
      ...baseDoc,
      approval: {
        ...baseDoc.approval,
        approvedVersion: 2,
      },
    };
    const res = evaluateQualityGate(baseIssue, outdatedDoc, DEFAULT_GATE_RULES);
    expect(res.gateStatus).toBe('PENDING_APPROVAL');
    expect(res.blockerFailures).toBe(1);
  });

  it('returns NEEDS_FIX when approval is Rejected', () => {
    const rejectedDoc: ConfluenceDocumentResult = {
      ...baseDoc,
      approval: {
        ...baseDoc.approval,
        workflowState: 'Rejected',
        isApproved: false,
        approvedVersion: null,
      },
    };
    const res = evaluateQualityGate(baseIssue, rejectedDoc, DEFAULT_GATE_RULES);
    expect(res.gateStatus).toBe('NEEDS_FIX');
  });

  it('returns NEEDS_FIX when required sections or Confluence spec are missing', () => {
    const noSpecRes = evaluateQualityGate({ ...baseIssue, confluenceUrl: null }, null, DEFAULT_GATE_RULES);
    expect(noSpecRes.gateStatus).toBe('NEEDS_FIX');

    const missingSectionsDoc: ConfluenceDocumentResult = {
      ...baseDoc,
      page: { ...baseDoc.page, sections: ['1. Цель'] },
    };
    const missingSecRes = evaluateQualityGate(baseIssue, missingSectionsDoc, DEFAULT_GATE_RULES);
    expect(missingSecRes.gateStatus).toBe('NEEDS_FIX');
    expect(missingSecRes.results.find((r) => r.ruleCode === 'REQUIRED_SECTIONS')?.passed).toBe(false);
  });

  it('formats Jira quality report comment cleanly', () => {
    const evaluation = evaluateQualityGate(baseIssue, baseDoc, DEFAULT_GATE_RULES);
    const comment = buildJiraQualityReportComment(baseIssue.jiraKey, evaluation);
    expect(comment).toContain('[SAP Quality Gate] SAP-200: READY FOR DEVELOPMENT (100%');
    expect(comment).toContain('[OK] Ссылка на техспеку в Confluence');
  });
});
