# Reimburse — Expense Management Demo

A minimal full-stack reimbursement system built with Next.js, Prisma, and SQLite.

## Stack
- **Next.js 14** (TypeScript, Pages Router)
- **Prisma ORM** + SQLite
- **NextAuth** for auth
- **Tailwind CSS** for styling

## Setup

```bash
# 1. Clone / copy the project, then:
npm install

# 2. Create .env file
cp .env.example .env

# 3. Create DB and push schema
npx prisma db push

# 4. Seed demo users
npm run db:seed

# 5. Run dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Demo Accounts

| Role     | Email           | Password |
|----------|-----------------|----------|
| Employee | emp@demo.com    | password |
| Manager  | mgr@demo.com    | password |
| Admin    | admin@demo.com  | password |

## Approval Flow

```
Employee submits → pending_manager
Manager approves → pending_admin
Admin approves   → approved
Either rejects   → rejected
```

## Features
- Role-based login (Employee / Manager / Admin)
- Expense submission with category, currency, description
- Receipt upload (stored in `/public/uploads`)
- Mock OCR extraction on upload
- Currency conversion (fixed rates → INR)
- Manager approval / rejection with notes
- Admin final approval / rejection with notes
- Clean, modern UI with stat cards per role
