# Drag-and-Drop Task Manager

A full-stack task manager application with drag-and-drop reordering, built with NestJS, Next.js, and PostgreSQL.

## Features

- **Authentication**: JWT-based auth with HttpOnly cookies.
- **Drag & Drop**: Instant optimistic UI updates using `@dnd-kit`.
- **Smart Ordering**: LexoRank-style string ranking to minimize database writes on reorder.
- **Strict TypeScript**: Shared API types between backend and frontend via OpenAPI generation.

## Tech Stack

- **Backend**: NestJS, Prisma, PostgreSQL
- **Frontend**: Next.js (App Router), React Query, Tailwind CSS
- **Monorepo**: pnpm workspaces

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm
- Docker

### Installation

1. **Install dependencies**

   ```bash
   pnpm install
   ```

2. **Start Database**

   ```bash
   docker-compose up -d
   ```

3. **Setup Environment**

   ```bash
   cp .env.example .env
   cp .env.example apps/api/.env
   ```

4. **Initialize Database**

   ```bash
   pnpm db:push
   ```

5. **Generate API Types**

   ```bash
   pnpm openapi
   ```

6. **Start Development Servers**

   ```bash
   pnpm dev
   ```

   - API: http://localhost:4400
   - Web: http://localhost:3000

## Architecture Decisions

### LexoRank Ordering Strategy

Instead of using integer indices (which require updating many rows on every move), we use a string-based rank (e.g., "0|h", "0|i").

- **Insertion**: A new task is placed between two existing rank strings (e.g., between "a" and "c" comes "b").
- **Efficiency**: Most reorder operations update **only 1 row** (the moved task).
- **Rebalancing**: If two ranks are too close (no characters left between them), we trigger a rebalance of the user's list.

### Monorepo & Type Sharing

We use a `packages/openapi` workspace to auto-generate TypeScript interfaces from the NestJS Swagger output. The frontend imports these types directly, ensuring 100% type safety for API calls without manual duplication.

## Trade-offs

- **Auth**: Used simple cookie-based JWT for speed. In production, I'd add refresh tokens and stricter CSRF protection.
- **Optimistic UI**: Revert logic is simple (refetch). A more robust solution would rollback to the exact previous cache state.
- **Validation**: Basic validation on DTOs. Could be more comprehensive.
