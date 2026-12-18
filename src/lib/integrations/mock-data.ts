import type { ConfluenceDocumentResult, JiraIssueDTO } from './types';

export interface MockStoreState {
  issues: Map<string, JiraIssueDTO>;
  documentsByUrl: Map<string, ConfluenceDocumentResult>;
  documentsByPageId: Map<string, ConfluenceDocumentResult>;
  comments: Map<string, Array<{ body: string; createdAt: string }>>;
}

function createInitialMockIssues(): JiraIssueDTO[] {
  return [
    {
      jiraKey: 'SAP-101',
      summary: '[FI] Автоматическая выверка авансовых платежей в валюте (F-53 / FB05)',
      issueType: 'Story',
      status: 'Analysis',
      priority: 'High',
      assigneeName: 'Алексей Соколов',
      assigneeKey: 'a.sokolov',
      epicKey: 'SAP-10',
      epicName: 'S/4HANA Treasury & Cash Automation',
      storyKey: 'SAP-10',
      storySummary: 'S/4HANA Treasury & Cash Automation',
      sapModule: 'FI',
      storyPoints: 5,
      description:
        'Разработать BAdI-расширение и фоновую программу ZFI_AUTO_CLEARING для автоматического выравнивания открытых позиций поставщиков с учетом курсовых разниц и НДС.',
      jiraUrl: 'https://jira.company.local/browse/SAP-101',
      confluenceUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410101',
      jiraUpdatedAt: '2026-12-17T14:20:00.000Z',
    },
    {
      jiraKey: 'SAP-102',
      summary: '[MM] Интеграция заявок на закупку (ME51N) с внешним ЭДО через PI/PO',
      issueType: 'Task',
      status: 'Spec Review',
      priority: 'Critical',
      assigneeName: 'Мария Волкова',
      assigneeKey: 'm.volkova',
      epicKey: 'SAP-12',
      epicName: 'Procurement Digitalization',
      storyKey: 'SAP-88',
      storySummary: 'Перевод закупочных документов в ЮЗЭДО',
      sapModule: 'MM',
      storyPoints: 8,
      description:
        'Настроить исходящий IDoc/SOAP интерфейс из S/4HANA MM в шину SAP PO при деблокировании заявки на закупку с поддержкой повторной отправки и журнала мониторинга.',
      jiraUrl: 'https://jira.company.local/browse/SAP-102',
      confluenceUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410102',
      jiraUpdatedAt: '2026-12-17T16:05:00.000Z',
    },
    {
      jiraKey: 'SAP-103',
      summary: '[SD] Ценообразование для дилерских скидок (VOFM routine 904)',
      issueType: 'Story',
      status: 'Spec Review',
      priority: 'High',
      assigneeName: 'Дмитрий Кузнецов',
      assigneeKey: 'd.kuznetsov',
      epicKey: 'SAP-15',
      epicName: 'B2B Sales Rebates 2026',
      storyKey: 'SAP-15',
      storySummary: 'B2B Sales Rebates 2026',
      sapModule: 'SD',
      storyPoints: 3,
      description:
        'Реализовать формулу расчета базисной стоимости в VOFM 904 для исключения акционных позиций из накопительной дилерской скидки при создании фактуры VF01.',
      jiraUrl: 'https://jira.company.local/browse/SAP-103',
      confluenceUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410103',
      jiraUpdatedAt: '2026-12-16T11:30:00.000Z',
    },
    {
      jiraKey: 'SAP-104',
      summary: '[PP] Печатная форма маршрутной карты заказа CO02 (Adobe Forms)',
      issueType: 'Task',
      status: 'Backlog',
      priority: 'Medium',
      assigneeName: 'Елена Морозова',
      assigneeKey: 'e.morozova',
      epicKey: 'SAP-19',
      epicName: 'MES & Shopfloor Paperless',
      storyKey: 'SAP-92',
      storySummary: 'Унификация производственных форм',
      sapModule: 'PP',
      storyPoints: null,
      description: 'Добавить QR-код операции и штрихкод партии в печатную форму.',
      jiraUrl: 'https://jira.company.local/browse/SAP-104',
      confluenceUrl: null,
      jiraUpdatedAt: '2026-12-15T09:15:00.000Z',
    },
    {
      jiraKey: 'SAP-105',
      summary: '[HCM] Выгрузка табелей Т-13 с учетом вахтовых графиков (PA30 / PT60)',
      issueType: 'Story',
      status: 'Analysis',
      priority: 'High',
      assigneeName: 'Игорь Петров',
      assigneeKey: 'i.petrov',
      epicKey: null,
      epicName: null,
      storyKey: null,
      storySummary: null,
      sapModule: 'HCM',
      storyPoints: 5,
      description:
        'Доработать отчет ZHR_T13_EXPORT для корректного отражения междувахтового отдыха и ночных часов в разрезе табельных номеров.',
      jiraUrl: 'https://jira.company.local/browse/SAP-105',
      confluenceUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410105',
      jiraUpdatedAt: '2026-12-17T08:45:00.000Z',
    },
    {
      jiraKey: 'SAP-106',
      summary: '[BW] Инкрементальный экстрактор по дебиторской задолженности (OData CDS)',
      issueType: 'Task',
      status: 'Ready for Development',
      priority: 'Medium',
      assigneeName: 'Анна Смирнова',
      assigneeKey: 'a.smirnova',
      epicKey: 'SAP-22',
      epicName: 'BW/4HANA Real-Time Finance',
      storyKey: 'SAP-22',
      storySummary: 'BW/4HANA Real-Time Finance',
      sapModule: 'BW',
      storyPoints: 5,
      description:
        'Создать CDS View с CDC-дельта механизмом для передачи проводок дебиторов из S/4HANA в BW/4HANA с задержкой не более 15 минут.',
      jiraUrl: 'https://jira.company.local/browse/SAP-106',
      confluenceUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410106',
      jiraUpdatedAt: '2026-12-17T17:10:00.000Z',
    },
    {
      jiraKey: 'SAP-107',
      summary: '[ABAP] Рефакторинг RFC-модуля Z_CRM_CREATE_BP под OData v4',
      issueType: 'Task',
      status: 'Spec Review',
      priority: 'Low',
      assigneeName: null,
      assigneeKey: null,
      epicKey: 'SAP-25',
      epicName: 'RAP & OData Modernization',
      storyKey: 'SAP-25',
      storySummary: 'RAP & OData Modernization',
      sapModule: 'ABAP',
      storyPoints: 8,
      description:
        'Перевести синхронный RFC вызов создания делового партнера на RAP Behavior Definition с валидацией ИНН/КПП и обработкой блокировок.',
      jiraUrl: 'https://jira.company.local/browse/SAP-107',
      confluenceUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410107',
      jiraUpdatedAt: '2026-12-14T13:00:00.000Z',
    },
    {
      jiraKey: 'SAP-108',
      summary: '[BASIS] Ролевой профиль и полномочия для Fiori Launchpad казначейства',
      issueType: 'Task',
      status: 'Analysis',
      priority: 'Medium',
      assigneeName: 'Сергей Лебедев',
      assigneeKey: 's.lebedev',
      epicKey: 'SAP-10',
      epicName: 'S/4HANA Treasury & Cash Automation',
      storyKey: 'SAP-101',
      storySummary: 'Автоматическая выверка авансовых платежей',
      sapModule: null,
      storyPoints: 2,
      description:
        'Сформировать каталог ролей PFCG, OData-сервисы IWSG/IWSV и матрицу SoD-проверок для роли главного казначея.',
      jiraUrl: 'https://jira.company.local/browse/SAP-108',
      confluenceUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410108',
      jiraUpdatedAt: '2026-12-17T12:00:00.000Z',
    },
  ];
}

function createInitialMockDocuments(): ConfluenceDocumentResult[] {
  return [
    {
      page: {
        pageId: '410101',
        title: 'TS-FI-101 Автоматическая выверка авансовых платежей',
        spaceKey: 'SAP',
        pageUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410101',
        authorName: 'Алексей Соколов',
        currentVersion: 4,
        sections: [
          '1. Цель и бизнес-требования',
          '2. Архитектура решения (BAdI / ZFI_AUTO_CLEARING)',
          '3. Полномочия и транспортный запрос',
          '4. Тест-кейсы и приемка',
        ],
      },
      approval: {
        pageId: '410101',
        workflowState: 'Approved',
        isApproved: true,
        approvedVersion: 4,
        provider: 'mock',
        approvers: [
          {
            name: 'Виктор Громов (SAP Lead)',
            role: 'SAP Tech Lead',
            status: 'APPROVED',
            decidedAt: '2026-12-17T13:50:00.000Z',
            comment: 'Архитектура и тест-кейсы согласованы, можно в разработку.',
          },
          {
            name: 'Ольга Орлова (FI Architect)',
            role: 'Solution Architect',
            status: 'APPROVED',
            decidedAt: '2026-12-17T11:20:00.000Z',
          },
        ],
      },
    },
    {
      page: {
        pageId: '410102',
        title: 'TS-MM-102 Интеграция заявок ME51N с ЭДО',
        spaceKey: 'SAP',
        pageUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410102',
        authorName: 'Мария Волкова',
        currentVersion: 3,
        sections: [
          '1. Цель и бизнес-контекст',
          '2. Архитектура интеграции S/4HANA -> SAP PO',
          '3. Маппинг полей и обработка ошибок',
          '4. Тест-кейсы (положительные и негативные)',
        ],
      },
      approval: {
        pageId: '410102',
        workflowState: 'In Progress',
        isApproved: false,
        approvedVersion: null,
        provider: 'mock',
        approvers: [
          {
            name: 'Виктор Громов (SAP Lead)',
            role: 'SAP Tech Lead',
            status: 'PENDING',
            decidedAt: null,
          },
          {
            name: 'Ольга Орлова (Integration Lead)',
            role: 'Integration Architect',
            status: 'APPROVED',
            decidedAt: '2026-12-17T15:10:00.000Z',
          },
        ],
      },
    },
    {
      page: {
        pageId: '410103',
        title: 'TS-SD-103 Формула ценообразования VOFM 904',
        spaceKey: 'SAP',
        pageUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410103',
        authorName: 'Дмитрий Кузнецов',
        currentVersion: 5,
        sections: [
          '1. Цель доработки',
          '2. Архитектура и логика VOFM 904',
          '3. Тест-кейсы расчета скидок',
        ],
      },
      approval: {
        pageId: '410103',
        workflowState: 'Approved',
        isApproved: true,
        approvedVersion: 3, // Устаревшая согласованная версия (текущая v5)
        provider: 'mock',
        approvers: [
          {
            name: 'Виктор Громов (SAP Lead)',
            role: 'SAP Tech Lead',
            status: 'APPROVED',
            decidedAt: '2026-12-14T10:00:00.000Z',
            comment: 'Согласована v3, после правок требуется пересогласование.',
          },
        ],
      },
    },
    {
      page: {
        pageId: '410105',
        title: 'TS-HCM-105 Выгрузка табелей Т-13',
        spaceKey: 'SAP',
        pageUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410105',
        authorName: 'Игорь Петров',
        currentVersion: 2,
        sections: [
          '1. Цель и бизнес-требования',
          '2. Описание алгоритма отбора данных',
        ],
      },
      approval: {
        pageId: '410105',
        workflowState: 'Draft',
        isApproved: false,
        approvedVersion: null,
        provider: 'mock',
        approvers: [
          {
            name: 'Виктор Громов (SAP Lead)',
            role: 'SAP Tech Lead',
            status: 'PENDING',
            decidedAt: null,
          },
        ],
      },
    },
    {
      page: {
        pageId: '410106',
        title: 'TS-BW-106 Инкрементальный экстрактор дебиторской задолженности',
        spaceKey: 'SAP',
        pageUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410106',
        authorName: 'Анна Смирнова',
        currentVersion: 2,
        sections: [
          '1. Цель задачи',
          '2. Архитектура CDS View и дельта-экстракции',
          '3. Тест-кейсы и нагрузочный профиль',
        ],
      },
      approval: {
        pageId: '410106',
        workflowState: 'Approved',
        isApproved: true,
        approvedVersion: 2,
        provider: 'mock',
        approvers: [
          {
            name: 'Виктор Громов (SAP Lead)',
            role: 'SAP Tech Lead',
            status: 'APPROVED',
            decidedAt: '2026-12-17T16:40:00.000Z',
          },
        ],
      },
    },
    {
      page: {
        pageId: '410107',
        title: 'TS-ABAP-107 Рефакторинг Z_CRM_CREATE_BP под RAP OData v4',
        spaceKey: 'SAP',
        pageUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410107',
        authorName: 'Архитектурный комитет',
        currentVersion: 2,
        sections: [
          '1. Цель',
          '2. Архитектура RAP сервиса',
          '3. Тест-кейсы',
        ],
      },
      approval: {
        pageId: '410107',
        workflowState: 'Rejected',
        isApproved: false,
        approvedVersion: null,
        provider: 'mock',
        approvers: [
          {
            name: 'Виктор Громов (SAP Lead)',
            role: 'SAP Tech Lead',
            status: 'REJECTED',
            decidedAt: '2026-12-15T18:00:00.000Z',
            comment: 'Не описана стратегия обработки конкурентных блокировок ENQUEUE.',
          },
        ],
      },
    },
    {
      page: {
        pageId: '410108',
        title: 'TS-BASIS-108 Ролевой профиль Fiori Launchpad казначейства',
        spaceKey: 'SAP',
        pageUrl: 'https://confluence.company.local/pages/viewpage.action?pageId=410108',
        authorName: 'Сергей Лебедев',
        currentVersion: 1,
        sections: [
          '1. Цель и перечень ролей',
          '2. Архитектура полномочий и SoD-матрица',
          '3. Тест-кейсы проверки доступа',
        ],
      },
      approval: {
        pageId: '410108',
        workflowState: 'Approved',
        isApproved: true,
        approvedVersion: 1,
        provider: 'mock',
        approvers: [
          {
            name: 'Виктор Громов (SAP Lead)',
            role: 'SAP Tech Lead',
            status: 'APPROVED',
            decidedAt: '2026-12-17T11:45:00.000Z',
          },
        ],
      },
    },
  ];
}

const globalForMock = globalThis as unknown as {
  __sapPortalMockStore?: MockStoreState;
};

export function getMockStore(): MockStoreState {
  if (!globalForMock.__sapPortalMockStore) {
    const issues = new Map<string, JiraIssueDTO>();
    for (const issue of createInitialMockIssues()) {
      issues.set(issue.jiraKey, issue);
    }

    const documentsByUrl = new Map<string, ConfluenceDocumentResult>();
    const documentsByPageId = new Map<string, ConfluenceDocumentResult>();
    for (const doc of createInitialMockDocuments()) {
      documentsByUrl.set(doc.page.pageUrl, doc);
      documentsByPageId.set(doc.page.pageId, doc);
    }

    globalForMock.__sapPortalMockStore = {
      issues,
      documentsByUrl,
      documentsByPageId,
      comments: new Map(),
    };
  }
  return globalForMock.__sapPortalMockStore;
}

export function resetMockStore(): void {
  globalForMock.__sapPortalMockStore = undefined;
}
