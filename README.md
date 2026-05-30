# Spending Tracker

A full-stack personal finance web app for tracking monthly expenses, setting spending goals, and generating PDF reports.

## Features

- **Expense Tracking** — Log expenses by category and browse spending month by month
- **Category Breakdown** — Visual breakdown of where your money goes each month
- **Spending Goals** — Set a monthly budget per category and track progress
- **Month-over-Month Comparison** — See how your spending this month compares to your historical average
- **PDF Reports** — Generate and download a monthly summary showing spending vs. goals for each category
- **Authentication** — Secure multi-user access powered by Clerk

## Tech Stack

**Frontend**
- React 19 + TypeScript
- Vite
- Tailwind CSS
- React Router
- Clerk (auth)
- jsPDF + jspdf-autotable (PDF generation)

**Backend**
- Node.js + Express + TypeScript
- Clerk Express SDK (auth middleware)

**Database**
- PostgreSQL (hosted on Neon)
- Prisma ORM

## Getting Started

### Prerequisites
- Node.js 18+
- A [Clerk](https://clerk.com) account
- A [Neon](https://neon.tech) PostgreSQL database

### 1. Clone the repository

```bash
git clone https://github.com/Andy-yng/Spending-Tracker.git
cd Spending-Tracker
```

### 2. Set up the server

```bash
cd server
npm install
```

Create a `.env` file in the `server/` directory:

```
DATABASE_URL="your_neon_connection_string"
CLERK_SECRET_KEY="your_clerk_secret_key"
CLERK_PUBLISHABLE_KEY="your_clerk_publishable_key"
PORT=3001
```

Run the database migration:

```bash
npx prisma migrate dev
```

Start the server:

```bash
npm run dev
```

### 3. Set up the client

```bash
cd client
npm install
```

Create a `.env` file in the `client/` directory:

```
VITE_CLERK_PUBLISHABLE_KEY="your_clerk_publishable_key"
```

Start the client:

```bash
npm run dev
```

### 4. Open the app

Visit [http://localhost:5173](http://localhost:5173)

## Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── pages/          # Dashboard, Goals
│   │   ├── lib/            # API helper
│   │   ├── types/          # TypeScript interfaces
│   │   └── constants.ts    # Shared category list
│
├── server/                 # Express backend
│   ├── src/
│   │   ├── routes/         # transactions, goals
│   │   ├── middleware/      # Clerk auth + user sync
│   │   └── lib/            # Prisma client
│   └── prisma/
│       └── schema.prisma   # Database schema
```
