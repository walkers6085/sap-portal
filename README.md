# SAP Quality Gate Portal

Портал предпродакшн-контроля готовности SAP-задач Jira и технических спецификаций Confluence перед передачей в разработку.

## Возможности

- Синхронизация задач из **Jira Data Center / Server** (`live`) или встроенного набора тестовых SAP-задач (`mock`).
- Проверка технических спецификаций в **Confluence Data Center / Server** (Comala Document Management, Page Approval или Labels): наличие страницы, статус согласования, актуальность согласованной версии, обязательные разделы.
- Настраиваемый движок правил Quality Gate (`BLOCKER` / `WARNING`) с автоматическим пересчётом оценок.
- Действия из карточки задачи: повторная проверка, отправка отчёта Quality Gate комментарием в Jira, перевод в `Ready for Development` (блокируется при невыполненных `BLOCKER`-правилах), а также mock-согласование для демонстрации.

## Стек

- Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4
- Prisma ORM + SQLite
- Zod, Lucide React, Vitest

## Быстрый старт

```bash
npm install
cp .env.example .env
npx prisma db push
npm run dev
```

По умолчанию в `.env` включён `INTEGRATION_MODE="mock"` — портал автоматически заполнит БД тестовыми задачами и правилами при первом открытии.

Для подключения к реальным Jira/Confluence Data Center установите в `.env`:
- `INTEGRATION_MODE="live"`
- `JIRA_BASE_URL`, `JIRA_PAT`, `JIRA_JQL`
- `CONFLUENCE_BASE_URL`, `CONFLUENCE_PAT`, `CONFLUENCE_APPROVAL_PROVIDER` (`comala` | `page-approval` | `label`)

## Скрипты

- `npm run dev` — запуск dev-сервера
- `npm run build` — production-сборка
- `npm run start` — запуск production-сервера
- `npm run lint` — проверка ESLint
- `npm test` — unit-тесты Vitest
