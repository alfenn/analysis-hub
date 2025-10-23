# Tech Stack Overview

Understanding the technology choices behind Analysis Hub.

## Core Technologies

### Next.js 16 (App Router)

**What it is**: A React framework for building full-stack web applications.

**Why we use it**:

- Server-side rendering (SSR) and static generation (SSG)
- Built-in routing with the App Router
- Server Actions for backend logic without API routes
- Excellent developer experience with hot reload
- Optimized for production with automatic code splitting

**Key features we use**:

- App Router (`src/app/` directory)
- Server Components (default)
- Server Actions (for mutations)
- Built-in API routes when needed
- Automatic image optimization

**Resources**:

- [Next.js Documentation](https://nextjs.org/docs)
- [App Router Guide](https://nextjs.org/docs/app)

---

### TypeScript

**What it is**: JavaScript with static type checking.

**Why we use it**:

- Catch errors at compile time
- Better IDE support and autocomplete
- Self-documenting code through types
- Easier refactoring and maintenance
- Type safety with our GraphQL API

**Key patterns**:

```typescript
// Type-safe component props
interface UserCardProps {
  name: string;
  email: string;
  id: number;
}

// Type-safe server actions
async function createUser(data: CreateUserInput): Promise<User> {
  // ...
}
```

**Resources**:

- [TypeScript Documentation](https://www.typescriptlang.org/docs/)

---

### Tailwind CSS v4

**What it is**: A utility-first CSS framework.

**Why we use it**:

- Rapid UI development
- Consistent design system
- No CSS file management
- Built-in responsive design
- Dark mode support

**Example**:

```tsx
<div className="flex items-center gap-4 rounded-lg bg-white p-6 shadow-md dark:bg-gray-800">
  <h2 className="text-xl font-semibold">Hello World</h2>
</div>
```

**Resources**:

- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

---

### GraphQL

**What it is**: A query language for APIs.

**Why we use it**:

- Request exactly the data you need
- Single endpoint for all data operations
- Strong typing and schema validation
- Excellent developer tools
- Real-time subscriptions support

**Example query**:

```graphql
query GetUser($id: Int!) {
  users_by_pk(id: $id) {
    id
    name
    email
    posts {
      id
      title
    }
  }
}
```

**Resources**:

- [GraphQL Documentation](https://graphql.org/learn/)

---

### Hasura

**What it is**: Instant GraphQL API on your Postgres database.

**Why we use it**:

- Auto-generated GraphQL API from database schema
- Real-time subscriptions out of the box
- Fine-grained access control
- Event triggers and scheduled events
- REST API compatibility

**Key features**:

- Automatic CRUD operations
- Relationship traversal
- Complex filtering and aggregations
- Role-based access control (RBAC)
- Remote schemas for custom business logic

**Resources**:

- [Hasura Documentation](https://hasura.io/docs)
- [Hasura Console](https://cloud.hasura.io/) (if using cloud)

---

### Neon Postgres

**What it is**: Serverless Postgres database with modern features.

**Why we use it**:

- Fully managed PostgreSQL
- Serverless architecture (scales to zero)
- Branch your database like Git
- Instant database creation
- Built-in connection pooling
- Cost-effective for development and production

**Key features**:

- Database branching for development
- Point-in-time restore
- Autoscaling and autosuspend
- Great for preview deployments

**Resources**:

- [Neon Documentation](https://neon.tech/docs)
- [Neon Console](https://console.neon.tech/)

---

### Clerk

**What it is**: Complete user authentication and management platform.

**Why we use it**:

- Drop-in authentication UI components
- Social login providers (Google, GitHub, etc.)
- User management dashboard
- Session management
- Multi-factor authentication
- Organization and team support

**Key features**:

- Pre-built sign-in/sign-up components
- Webhooks for user sync
- Role-based access control
- JWT tokens for API authentication
- User profile management
- Next.js optimized with middleware

**Resources**:

- [Clerk Documentation](https://clerk.com/docs)
- [Next.js Integration](https://clerk.com/docs/quickstarts/nextjs)

---

### Trigger.dev

**What it is**: Background job processing platform for Next.js.

**Why we use it**:

- Reliable long-running tasks
- Built-in retry logic
- Job monitoring and logs
- Scheduled jobs (cron)
- Event-driven workflows
- Type-safe with TypeScript

**Key features**:

- Local development support
- Real-time job monitoring
- Automatic retries
- Scheduled tasks
- Webhook processing
- Integration with external APIs

**Resources**:

- [Trigger.dev Documentation](https://trigger.dev/docs)
- [Next.js Integration](https://trigger.dev/docs/documentation/frameworks/nextjs)

---

### Vercel

**What it is**: Platform for deploying and hosting Next.js applications.

**Why we use it**:

- Built by the Next.js team
- Zero-config deployments
- Automatic HTTPS and CDN
- Preview deployments for every PR
- Edge functions support
- Built-in analytics

**Key features**:

- Git integration (auto-deploy on push)
- Environment variables per environment
- Custom domains
- Serverless functions
- Edge middleware

**Resources**:

- [Vercel Documentation](https://vercel.com/docs)

---

## Architecture Overview

```
┌─────────────────────────────────────────┐
│           User's Browser                │
│  (React Components + Client Actions)    │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│         Next.js Server                  │
│  • Server Components                    │
│  • Server Actions                       │
│  • Clerk Authentication                 │
│  • API Routes (if needed)               │
└──────┬─────┬─────────────────────┬──────┘
       │     │                     │
       │     │                     ▼
       │     │           ┌─────────────────┐
       │     │           │  Trigger.dev    │
       │     │           │  • Background   │
       │     │           │    Jobs         │
       │     │           │  • Scheduled    │
       │     │           │    Tasks        │
       │     │           └─────────────────┘
       │     ▼
       │  ┌──────────────────────────────┐
       │  │      Clerk Service           │
       │  │  • User Management           │
       │  │  • Authentication            │
       │  │  • Sessions                  │
       │  └──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────┐
│           Hasura Engine                 │
│  • GraphQL API                          │
│  • Authorization (Clerk JWT)            │
│  • Real-time Subscriptions              │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│        Neon Postgres Database           │
│  • Data Storage                         │
│  • User Data (synced from Clerk)        │
│  • Relationships & Indexes              │
└─────────────────────────────────────────┘
```

## Data Flow

### Reading Data

1. User visits a page (Clerk authenticates)
2. Next.js Server Component fetches data from Hasura
3. Hasura validates JWT and queries Neon Postgres
4. Data flows back and renders to HTML
5. Sent to browser (minimal JavaScript)

### Writing Data

1. User submits a form (authenticated via Clerk)
2. Client calls a Server Action
3. Server Action validates and calls Hasura GraphQL API
4. Hasura mutates data in Neon Postgres
5. Response returned to client
6. UI updates (optimistic or via revalidation)

### Background Jobs

1. Server Action triggers an event
2. Trigger.dev receives event and queues job
3. Job runs asynchronously (can take hours)
4. Job updates database via Hasura
5. User gets notified when complete

## Development Workflow

```
1. Developer writes code locally
   ↓
2. Git push to feature branch
   ↓
3. Vercel creates preview deployment
   ↓
4. Team reviews preview
   ↓
5. Merge to main branch
   ↓
6. Vercel deploys to production
```

## Environment Separation

| Environment | Database            | Hasura           | Deployment      |
| ----------- | ------------------- | ---------------- | --------------- |
| Local Dev   | Neon Dev Branch     | Local/Dev Hasura | localhost:3000  |
| Preview     | Neon Preview Branch | Preview Hasura   | \*.vercel.app   |
| Production  | Neon Main Branch    | Prod Hasura      | your-domain.com |

---

## Why This Stack?

### Developer Experience

- Fast iteration with hot reload
- Type safety across the stack
- Minimal boilerplate
- Great debugging tools

### Performance

- Server-side rendering for fast initial loads
- Automatic code splitting
- Edge CDN delivery via Vercel
- Efficient database queries via GraphQL

### Scalability

- Serverless architecture
- Database connection pooling
- Automatic scaling on Vercel
- Real-time capabilities with subscriptions

### Cost Efficiency

- Pay-as-you-go pricing
- Generous free tiers for development
- Scales to zero when not in use
- No infrastructure management overhead

---

**Next**: Learn how to [set up your development environment](./setup.md) →
