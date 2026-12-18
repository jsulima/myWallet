# MyWallet — Personal Finance App

React + TypeScript SPA for personal finance management. It talks to the [myWallet Backend API](../myWalletBackend/README.md) and stores the JWT in `localStorage`.

> [!NOTE]
> Історія БД (перехід PostgreSQL → MySQL), деплой через Jenkins та практики розробки описані в [../myWalletBackend/docs/ENGINEERING_NOTES.md](../myWalletBackend/docs/ENGINEERING_NOTES.md).

## Features

- 💰 **Multi-currency wallets** — USD/UAH (and other supported currencies), balances, ordering, wallet types and colors; total balance shown in USD.
- 💸 **Transactions** — income/expense CRUD with category assignment and automatic balance updates on the backend.
- 🔁 **Transfers** between wallets with an explicit exchange rate.
- 📊 **Budgets & periods** — named budget periods, analytics per period and per category.
- 🔄 **Subscriptions** — recurring payments with next-payment dates and manual pay.
- 📅 **Planned expenses** — expected amounts, frequency and due day; linking a transaction to one is manual (`Link` defaults to `None`) or done via the dedicated «Pay Now» flow.
- 💳 **Credits/loans** — CRUD, payment flow and debt summary.
- 🎯 **Savings goals** with progress tracking.
- 🌍 **EN/UK localization** via `react-i18next` with browser language detection.
- 🔐 **Protected routes** — unauthenticated users are redirected to `/login`.

## Tech Stack

- **React 18.3**, **TypeScript 5.6**, **Vite 6.4**
- **React Router 7** (file routes are lazy-loaded in `src/app/routes.tsx`)
- **Tailwind CSS 4**, Radix UI / MUI / shadcn-style components
- **Recharts** (charts), **Lucide React** (icons), **date-fns**, **motion**
- **i18next / react-i18next** + browser language detector
- **Fetch API** via `src/app/services/api.ts`, **JWT in `localStorage`** (`mywallet_token`)
- **Vitest 4** + Testing Library for component tests

## Getting Started

### Prerequisites

- Node.js 18+
- The backend API running at `http://localhost:4000` (see [backend README](../myWalletBackend/README.md))

### Installation

1. **Install dependencies**

   ```bash
   cd myWallet
   npm install
   ```

2. **Configure the API URL** (optional). Copy `.env.example` to `.env` and adjust:

   ```env
   VITE_API_BASE=http://localhost:4000/api
   ```

   Without it the app uses `http://localhost:4000/api`.

3. **Run the dev server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:5173`.

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Vite dev server on port 5173 |
| `npm run build` | Production build into `dist/` (tracked in git) |
| `npm run preview` | Preview build on port 3000 |
| `npm test` | Vitest in watch mode |
| `npx vitest run` | Single test run (3 files, 16 tests) |

> `dist/` is tracked in git in this repository too — run `npm run build` after changing `src/`.

## Routes

| Path | Page | Access |
|---|---|---|
| `/` | Start page | public |
| `/signup`, `/login` | Authentication | public |
| `/add-wallet` | Add wallet | protected |
| `/dashboard` | Financial overview | protected |
| `/transactions` | Transaction list | protected |
| `/categories` | Categories | protected |
| `/savings` | Savings goals | protected |
| `/credits` | Credits/loans | protected |
| `/budget` | Budgets and periods | protected |
| `/budget/analytics/:categoryId` | Budget analytics | protected |
| `/subscriptions` | Subscriptions | protected |
| `/planned-expenses` | Planned expenses | protected |
| `/archive` | Archive / comparisons | protected |

## Architecture

- `src/app/services/api.ts` — single backend wrapper: adds `Authorization: Bearer …`, unwraps Zod error arrays into a message, exposes domain API objects (`authApi`, `walletApi`, `transactionApi`, `budgetApi`, `budgetPeriodApi`, `creditApi`, `subscriptionApi`, `plannedExpenseApi`, `currencyApi`, …). Amounts stay JS numbers: the API stores them as SQL `DECIMAL` but serializes them back to numbers.
- `src/app/context/AppContext.tsx` — one `AppProvider` exposing domain contexts: `AuthContext`, `WalletContext`, `CategoryContext`, `TransactionContext`, `SavingsContext`, `CreditContext`, `BudgetContext`, `SubscriptionContext`, `PlannedExpenseContext`. Data is refetched after mutations via `refreshAllData`.
- `src/app/routes.tsx` — lazy-loaded routes wrapped in `ProtectedRoute`.
- `src/main.tsx` — mounts the app, `i18n` and `AppProvider`.
- Login stores the JWT in `localStorage`; logout calls `POST /auth/logout` first (server increments `tokenVersion`), then removes the local token even if that request fails.

## Project Structure

```
myWallet/
├── src/
│   ├── app/
│   │   ├── components/     # layout, dialogs, UI primitives (ui/, figma/)
│   │   ├── context/        # AppContext.tsx — domain contexts
│   │   ├── i18n/           # config.ts + locales/{en,uk}.json
│   │   ├── pages/          # route pages (+ Credits/, Budget/ subfolders)
│   │   ├── services/       # api.ts — backend client
│   │   ├── routes.tsx
│   │   └── App.tsx
│   ├── styles/             # Tailwind/theme/font styles
│   ├── test/setup.ts
│   └── main.tsx
├── dist/                   # production build (tracked in git)
├── .env.example
├── index.html
└── vite.config.ts
```

## Current State

The SPA is fully integrated with the backend: its state is synchronized with **MySQL** through the Node.js API (the earlier PostgreSQL setup described in `lxc_setup.md` is historical). Authentication persists via JWT in `localStorage`; rates are read from `/api/currency/rates`.

## License

Private / Proprietary.

## Contributing

This is a personal project. If you have suggestions or find bugs, please open an issue.
