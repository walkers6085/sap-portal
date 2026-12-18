import type { RuleSeverity } from '../integrations/types';

export interface GateRuleDefinition {
  code: string;
  title: string;
  description: string;
  enabled: boolean;
  severity: RuleSeverity;
  sortOrder: number;
  configJson: string;
}

export const DEFAULT_GATE_RULES: GateRuleDefinition[] = [
  {
    code: 'SPEC_LINK_EXISTS',
    title: 'Ссылка на техспеку в Confluence',
    description:
      'В задаче Jira должна быть указана валидная ссылка на страницу технической спецификации в Confluence.',
    enabled: true,
    severity: 'BLOCKER',
    sortOrder: 10,
    configJson: '{}',
  },
  {
    code: 'CONFLUENCE_APPROVED',
    title: 'Согласование техспеки руководителем',
    description:
      'Страница техспеки в Confluence должна иметь статус согласования Approved (Comala / Page Approval / Label).',
    enabled: true,
    severity: 'BLOCKER',
    sortOrder: 20,
    configJson: '{}',
  },
  {
    code: 'APPROVED_VERSION_ACTUAL',
    title: 'Актуальность согласованной версии',
    description:
      'Согласованная версия страницы Confluence должна совпадать с текущей опубликованной версией.',
    enabled: true,
    severity: 'BLOCKER',
    sortOrder: 30,
    configJson: '{}',
  },
  {
    code: 'REQUIRED_SECTIONS',
    title: 'Обязательные разделы техспеки',
    description:
      'В заголовках техспеки Confluence должны присутствовать разделы: Цель, Архитектура, Тест-кейсы.',
    enabled: true,
    severity: 'BLOCKER',
    sortOrder: 40,
    configJson: JSON.stringify({
      requiredSections: ['Цель', 'Архитектура', 'Тест-кейсы'],
    }),
  },
  {
    code: 'EPIC_OR_STORY_LINKED',
    title: 'Привязка к Epic / User Story',
    description:
      'Задача разработки должна быть привязана к родительскому Epic или User Story в Jira.',
    enabled: true,
    severity: 'BLOCKER',
    sortOrder: 50,
    configJson: '{}',
  },
  {
    code: 'STORY_POINTS_ESTIMATED',
    title: 'Оценка трудозатрат (Story Points)',
    description: 'Поле Story Points в Jira должно быть заполнено положительным значением.',
    enabled: true,
    severity: 'WARNING',
    sortOrder: 60,
    configJson: '{}',
  },
  {
    code: 'DESCRIPTION_COMPLETE',
    title: 'Подробное описание в Jira',
    description: 'Описание задачи в Jira должно содержать не менее 40 символов.',
    enabled: true,
    severity: 'WARNING',
    sortOrder: 70,
    configJson: JSON.stringify({ minLength: 40 }),
  },
  {
    code: 'SAP_MODULE_SPECIFIED',
    title: 'Указан SAP-модуль (компонент)',
    description: 'У задачи в Jira должен быть указан компонент SAP (FI, MM, SD, PP, HCM, BW, ABAP, BASIS).',
    enabled: true,
    severity: 'WARNING',
    sortOrder: 80,
    configJson: '{}',
  },
];
