# FinTrack AI — Personal Finance Management System

FinTrack AI is a full-stack personal finance management web application built with React, TypeScript, Tailwind CSS, Express.js, Mongoose (MongoDB Atlas), and the Google Gemini API.

## Features

- **Authentication & User Management**: Registration, login, logout, forgot/reset password flow, profile picture upload, change password, and permanent account deletion. Protected routes use JWTs in HTTP-only `Secure; SameSite=None; Partitioned` cookies with CSRF origin/header verification and rate limiting.
- **Dashboard**: Real-time balance, income, expenses, net savings, savings rate, financial health summary, income vs. expenses bar chart, category donut chart, monthly trend area chart, budget progress indicators, and period filters (`Today`, `This Week`, `This Month`, `Last Month`, `This Year`, `Custom`).
- **Income & Expense Management**: Full CRUD with server-side pagination, search, category/date filters, sorting by date or amount, payment method tracking, receipt image uploads (PNG/JPEG/WebP up to 2 MB), detail drawer, and custom category management (create, rename, safe delete with reassignment).
- **Budget Management**: Monthly overall and per-category budgets in XAF, USD, EUR, or GBP with real spending utilization, remaining amounts, warning thresholds, and exceeded alerts.
- **Savings Goals**: Target amounts, target dates, deposit/withdrawal contribution logs, progress tracking, and milestone completion.
- **Reports & Analytics**: Monthly and annual visualizations, top expense category analysis, safe CSV export, and printable PDF report layout.
- **AI Financial Assistant**: Powered by Google Gemini (`gemini-helium`) via the `@google/genai` Interactions API on the backend. Answers questions and generates monthly reviews grounded strictly in the authenticated user's own database records.
- **Notifications & Settings**: Automatic in-app alerts for budget warnings, exceeded budgets, unusual spending, and savings milestones; multi-currency defaults (`XAF` default, `USD`, `EUR`, `GBP`), date format, language preference, and light/dark themes.

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts
- **Backend**: Node.js, Express.js, TypeScript, Zod, Helmet, Express Rate Limit, bcryptjs, jsonwebtoken
- **Database**: MongoDB Atlas via Mongoose ODM (with an automatic server-side local store fallback when `MONGODB_URI` is not yet configured, for seamless local preview)
- **AI**: Google Gemini API (`@google/genai` Interactions API, server-side only)

## Project Structure

```
/
  server.ts                     # Express + Vite entry point (port 3000)
  server/src/
    config/                     # Env, DB connector (MongoDB / fallback), Gemini client
    controllers/                # Auth, Categories, Transactions, Budgets, Savings, Reports, Notifications, AI
    middleware/                 # JWT cookie auth, CSRF check, centralized error handler
    models/                     # Mongoose schemas, indexes, TypeScript types
    repositories/               # Unified data access layer scoped by userId
    routes/                     # REST API routes with rate limits
    services/                   # Default category seeder, notifications engine, Gemini AI service
    utils/                      # Pure financial calculations, currency helpers, errors, unit tests
    validators/                 # Zod input validation schemas
  src/
    components/                 # Modals, drawers, confirmation dialog, empty state, chart tooltip
    contexts/                   # AuthContext (session + theme), ToastContext
    layouts/                    # Responsive AppShell sidebar + header
    pages/                      # Auth, Dashboard, Income/Expenses, Budgets, Savings, Reports, AI, Notifications, Settings
    services/                   # Typed fetch client
    types/                      # Shared frontend interfaces
    utils/                      # Formatting helpers and unit tests
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/fintrack"
```

- When `MONGODB_URI` is configured, all collections are persisted in MongoDB Atlas via Mongoose.
- When `MONGODB_URI` is empty, the server uses an atomic local file store at `.data/fintrack-store.json` so preview and testing work immediately without external setup.
- Optional: set `JWT_SECRET` in production deployments so sessions survive server restarts.

## Development Commands

```bash
npm install      # Install dependencies
npm run dev      # Start full-stack Express + Vite server on port 3000
npm test         # Run pure calculation and formatting unit tests
npm run lint     # Type-check with TypeScript
npm run build    # Build Vite client and bundle server to dist/server.js
npm start        # Run production bundle (dist/server.js)
```

## REST API Overview

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password`, `DELETE /api/auth/account`
- **Categories**: `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id`
- **Transactions**: `GET /api/transactions`, `POST /api/transactions`, `GET /api/transactions/:id`, `PUT /api/transactions/:id`, `DELETE /api/transactions/:id`
- **Budgets**: `GET /api/budgets`, `POST /api/budgets`, `PUT /api/budgets/:id`, `DELETE /api/budgets/:id`
- **Savings**: `GET /api/savings`, `POST /api/savings`, `PUT /api/savings/:id`, `POST /api/savings/:id/contributions`, `DELETE /api/savings/:id`
- **Reports**: `GET /api/reports/summary`, `GET /api/reports/monthly`, `GET /api/reports/categories`, `GET /api/reports/export/csv`
- **Notifications**: `GET /api/notifications`, `PUT /api/notifications/read-all`, `PUT /api/notifications/:id/read`, `DELETE /api/notifications/:id`
- **AI Assistant**: `GET /api/ai/history`, `POST /api/ai/chat`, `POST /api/ai/analyze`, `DELETE /api/ai/history`
