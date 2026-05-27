# FormBuilder SaaS

A production-style form builder SaaS where users can create dynamic forms, publish shareable form links, and collect responses. Built with Turborepo, tRPC, Next.js, Express, Drizzle ORM, and Zod.

## Features
- **Dynamic Form Builder**: Create forms with short text, long text, email, number, single select, multi-select, rating, and date fields.
- **Form Management**: Edit, publish/unpublish, and manage form visibility (Public/Unlisted/Private).
- **Public Form Filling**: Respondents can fill out published forms without logging in.
- **Analytics & Responses**: View individual submissions and basic analytics for each form.
- **Rate Limiting**: Built-in protection against spam for public form submissions.
- **Type-safe APIs**: Fully type-safe communication between frontend and backend using tRPC.
- **API Documentation**: Interactive documentation powered by Scalar.

## Tech Stack
- **Framework**: [Turborepo](https://turbo.build/repo)
- **Frontend**: [Next.js](https://nextjs.org/) (App Router)
- **Backend**: [Express](https://expressjs.com/)
- **API**: [tRPC](https://trpc.io/)
- **ORM**: [Drizzle ORM](https://orm.drizzle.team/)
- **Validation**: [Zod](https://zod.dev/)
- **Documentation**: [Scalar](https://scalar.com/)
- **Database**: PostgreSQL

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- pnpm
- Docker (for PostgreSQL)

### Setup Instructions
1. **Clone the repository**
2. **Install dependencies**
   ```bash
   pnpm install
   ```
3. **Setup environment variables**
   Create a `.env` file in the root directory (refer to the `.env` configuration in the project).
   ```bash
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/dev
   PORT=3001
   ```
4. **Start the database**
   ```bash
   docker compose up -d
   ```
5. **Run migrations and seed data**
   ```bash
   pnpm --filter @repo/database db:generate
   # Ensure DB is up before running next commands
   pnpm --filter @repo/database db:migrate
   pnpm --filter @repo/database db:seed
   ```
6. **Start the development server**
   ```bash
   pnpm dev
   ```

## 🔐 Demo Credentials
You can log in to the creator dashboard or administration panel using these credentials:

**Creator Account (User Role)**
- **Email**: `demo@example.com`
- **Password**: `demo123`

**Platform Admin Account (Admin Role)**
- **Email**: `admin@example.com`
- **Password**: `admin123`

## 📚 API Documentation
The interactive Scalar API documentation is available at:
- **Local**: `http://localhost:3001/docs`

## Project Structure
- `apps/web`: Next.js frontend application.
- `apps/api`: Express backend server exposing tRPC and OpenAPI.
- `packages/database`: Drizzle ORM schemas and migrations.
- `packages/services`: Shared business logic and Zod schemas.
- `packages/trpc`: Shared tRPC router definitions and client/server utilities.
