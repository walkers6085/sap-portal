import type {
  ConfluenceDocumentResult,
  GateStatus,
  JiraIssueDTO,
  RuleSeverity,
} from '../integrations/types';
import type { GateRuleDefinition } from './rules';

export interface RuleCheckResult {
  ruleCode: string;
  ruleTitle: string;
  severity: RuleSeverity;
  passed: boolean;
  message: string;
}

export interface QualityGateEvaluation {
  gateStatus: GateStatus;
  gateScore: number;
  passedRules: number;
  totalRules: number;
  blockerFailures: number;
  warningFailures: number;
  results: RuleCheckResult[];
}

function parseConfig(configJson: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(configJson);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function evaluateSingleRule(
  rule: GateRuleDefinition,
  issue: JiraIssueDTO,
  docResult: ConfluenceDocumentResult | null
): RuleCheckResult {
  const severity: RuleSeverity = rule.severity === 'WARNING' ? 'WARNING' : 'BLOCKER';
  const config = parseConfig(rule.configJson);

  switch (rule.code) {
    case 'SPEC_LINK_EXISTS': {
      const hasUrl = Boolean(issue.confluenceUrl?.trim());
      const loaded = Boolean(docResult);
      if (!hasUrl) {
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: false,
          message: 'В задаче Jira не найдена ссылка на страницу Confluence.',
        };
      }
      if (!loaded) {
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: false,
          message: `Ссылка на Confluence указана (${issue.confluenceUrl}), но страницу не удалось прочитать.`,
        };
      }
      return {
        ruleCode: rule.code,
        ruleTitle: rule.title,
        severity,
        passed: true,
        message: `Техспека «${docResult!.page.title}» (v${docResult!.page.currentVersion}) привязана и доступна.`,
      };
    }

    case 'CONFLUENCE_APPROVED': {
      if (!docResult) {
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: false,
          message: 'Невозможно проверить согласование: страница Confluence не загружена.',
        };
      }
      if (docResult.approval.isApproved && docResult.approval.workflowState === 'Approved') {
        const approversCount = docResult.approval.approvers.filter((a) => a.status === 'APPROVED').length;
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: true,
          message: `Техспека согласована (${docResult.approval.provider}, подтверждений: ${approversCount}).`,
        };
      }
      if (docResult.approval.workflowState === 'Rejected') {
        const rejectReason = docResult.approval.approvers.find((a) => a.status === 'REJECTED')?.comment;
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: false,
          message: rejectReason
            ? `Согласование отклонено: ${rejectReason}`
            : 'Согласование техспеки отклонено руководителем (Rejected).',
        };
      }
      return {
        ruleCode: rule.code,
        ruleTitle: rule.title,
        severity,
        passed: false,
        message: `Текущий статус согласования: ${docResult.approval.workflowState}. Ожидается подпись руководителя.`,
      };
    }

    case 'APPROVED_VERSION_ACTUAL': {
      if (!docResult) {
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: false,
          message: 'Страница Confluence отсутствует — проверка версии невозможна.',
        };
      }
      const { currentVersion } = docResult.page;
      const { approvedVersion, isApproved } = docResult.approval;
      if (!isApproved || approvedVersion == null) {
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: false,
          message: `Текущая версия страницы v${currentVersion} ещё не имеет согласованной ревизии.`,
        };
      }
      if (approvedVersion < currentVersion) {
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: false,
          message: `Согласована устаревшая версия v${approvedVersion}, текущая версия — v${currentVersion}. Требуется пересогласование.`,
        };
      }
      return {
        ruleCode: rule.code,
        ruleTitle: rule.title,
        severity,
        passed: true,
        message: `Согласована актуальная версия страницы (v${approvedVersion} из v${currentVersion}).`,
      };
    }

    case 'REQUIRED_SECTIONS': {
      if (!docResult) {
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: false,
          message: 'Разделы техспеки не проверены: страница Confluence не загружена.',
        };
      }
      const requiredRaw = Array.isArray(config.requiredSections)
        ? config.requiredSections.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : ['Цель', 'Архитектура', 'Тест-кейсы'];

      const lowerSections = docResult.page.sections.map((s) => s.toLowerCase());
      const missing = requiredRaw.filter(
        (req) => !lowerSections.some((sec) => sec.includes(req.toLowerCase()))
      );

      if (missing.length > 0) {
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: false,
          message: `В техспеке отсутствуют обязательные разделы: ${missing.join(', ')}.`,
        };
      }
      return {
        ruleCode: rule.code,
        ruleTitle: rule.title,
        severity,
        passed: true,
        message: `Все обязательные разделы найдены (${requiredRaw.join(', ')}).`,
      };
    }

    case 'EPIC_OR_STORY_LINKED': {
      const hasLink = Boolean(issue.epicKey?.trim() || issue.storyKey?.trim());
      if (!hasLink) {
        return {
          ruleCode: rule.code,
          ruleTitle: rule.title,
          severity,
          passed: false,
          message: 'Задача не привязана ни к Epic, ни к User Story.',
        };
      }
      const parts = [
        issue.epicKey ? `Epic ${issue.epicKey}` : null,
        issue.storyKey && issue.storyKey !== issue.epicKey ? `Story ${issue.storyKey}` : null,
      ].filter(Boolean);
      return {
        ruleCode: rule.code,
        ruleTitle: rule.title,
        severity,
        passed: true,
        message: `Найдена связь: ${parts.join(', ')}.`,
      };
    }

    case 'STORY_POINTS_ESTIMATED': {
      const valid = typeof issue.storyPoints === 'number' && issue.storyPoints > 0;
      return {
        ruleCode: rule.code,
        ruleTitle: rule.title,
        severity,
        passed: valid,
        message: valid
          ? `Оценка трудозатрат указана: ${issue.storyPoints} SP.`
          : 'Не проставлена оценка Story Points (> 0).',
      };
    }

    case 'DESCRIPTION_COMPLETE': {
      const minLength = typeof config.minLength === 'number' && config.minLength > 0 ? config.minLength : 40;
      const len = (issue.description ?? '').trim().length;
      const passed = len >= minLength;
      return {
        ruleCode: rule.code,
        ruleTitle: rule.title,
        severity,
        passed,
        message: passed
          ? `Описание заполнено (${len} символов).`
          : `Описание слишком короткое (${len} симв., минимум ${minLength}).`,
      };
    }

    case 'SAP_MODULE_SPECIFIED': {
      const hasModule = Boolean(issue.sapModule?.trim());
      return {
        ruleCode: rule.code,
        ruleTitle: rule.title,
        severity,
        passed: hasModule,
        message: hasModule
          ? `Указан SAP-модуль: ${issue.sapModule}.`
          : 'В Jira не указан компонент SAP-модуля (FI/MM/SD/...).',
      };
    }

    default:
      return {
        ruleCode: rule.code,
        ruleTitle: rule.title,
        severity,
        passed: true,
        message: 'Правило проверено.',
      };
  }
}

const APPROVAL_ONLY_CODES = new Set(['CONFLUENCE_APPROVED', 'APPROVED_VERSION_ACTUAL']);

export function evaluateQualityGate(
  issue: JiraIssueDTO,
  docResult: ConfluenceDocumentResult | null,
  rules: GateRuleDefinition[]
): QualityGateEvaluation {
  const activeRules = [...rules]
    .filter((r) => r.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const results = activeRules.map((rule) => evaluateSingleRule(rule, issue, docResult));
  const totalRules = results.length;
  const passedRules = results.filter((r) => r.passed).length;
  const failedBlockers = results.filter((r) => !r.passed && r.severity === 'BLOCKER');
  const failedWarnings = results.filter((r) => !r.passed && r.severity === 'WARNING');

  let gateStatus: GateStatus = 'READY';
  if (failedBlockers.length > 0) {
    const isOnlyApprovalPending =
      Boolean(docResult) &&
      docResult?.approval.workflowState !== 'Rejected' &&
      failedBlockers.every((f) => APPROVAL_ONLY_CODES.has(f.ruleCode));
    gateStatus = isOnlyApprovalPending ? 'PENDING_APPROVAL' : 'NEEDS_FIX';
  }

  const gateScore = totalRules > 0 ? Math.round((passedRules / totalRules) * 100) : 100;

  return {
    gateStatus,
    gateScore,
    passedRules,
    totalRules,
    blockerFailures: failedBlockers.length,
    warningFailures: failedWarnings.length,
    results,
  };
}

export function buildJiraQualityReportComment(
  jiraKey: string,
  evaluation: QualityGateEvaluation
): string {
  const statusLabel =
    evaluation.gateStatus === 'READY'
      ? 'READY FOR DEVELOPMENT'
      : evaluation.gateStatus === 'PENDING_APPROVAL'
        ? 'ОЖИДАЕТ СОГЛАСОВАНИЯ ТЕХСПЕКИ'
        : 'ТРЕБУЮТСЯ ДОРАБОТКИ';

  const lines = [
    `[SAP Quality Gate] ${jiraKey}: ${statusLabel} (${evaluation.gateScore}%, пройдено ${evaluation.passedRules}/${evaluation.totalRules})`,
    '',
    ...evaluation.results.map(
      (r) => `- ${r.passed ? '[OK]' : `[${r.severity}]`} ${r.ruleTitle}: ${r.message}`
    ),
  ];
  return lines.join('\n');
}
