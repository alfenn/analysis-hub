# Development Setup

Complete guide to setting up your development environment for Analysis Hub.

## Prerequisites

### Required Software

1. **nvm (Node Version Manager)** - Recommended way to install Node.js

   Install nvm:

   ```bash
   # macOS/Linux
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

   # Windows - use nvm-windows
   # Download from: https://github.com/coreybutler/nvm-windows/releases
   ```

   Restart your terminal, then install Node.js:

   ```bash
   nvm install 20
   nvm use 20
   nvm alias default 20
   ```

   Verify installation:

   ```bash
   node --version  # Should be v20.x.x or higher
   npm --version   # Should be 10.x.x or higher (comes with Node.js)
   ```

   > **Why nvm?** nvm allows you to easily switch between Node.js versions, which is useful when working on multiple projects or testing compatibility.

2. **Git**

   ```bash
   git --version
   ```

   [Download Git](https://git-scm.com/)

3. **Code Editor**
   - Recommended: [VS Code](https://code.visualstudio.com/)
   - With extensions:
     - ESLint
     - Prettier
     - Tailwind CSS IntelliSense
     - GraphQL

### Alternative: Direct Node.js Installation

If you prefer not to use nvm, you can install Node.js directly:

- [Download Node.js 20.x](https://nodejs.org/) (npm comes bundled with it)
- Verify with `node --version` and `npm --version`

## Project Setup

### 1. Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd analysis-hub

# Install dependencies
npm install
```

### 2. Environment Configuration

Create a `.env.local` file in the project root:

```bash
cp .env.example .env.local  # If example exists, or create new file
```

Add your environment variables:

```env
# ==================================
# Hasura Configuration
# ==================================
NEXT_PUBLIC_HASURA_GRAPHQL_URL=https://your-project.hasura.app/v1/graphql
HASURA_ADMIN_SECRET=your-hasura-admin-secret

# ==================================
# Database Configuration (Optional)
# ==================================
# Usually not needed as Hasura handles DB connection
# Only required for direct database access or migrations
DATABASE_URL=postgresql://user:password@your-db.neon.tech/dbname?sslmode=require

# ==================================
# Next.js Configuration
# ==================================
NEXT_PUBLIC_APP_URL=http://localhost:3000

# ==================================
# Authentication (if implemented)
# ==================================
# NEXTAUTH_URL=http://localhost:3000
# NEXTAUTH_SECRET=generate-a-secret
```

> **Getting credentials**: Ask your team lead or check your team's password manager for development environment credentials.

### 3. Verify Installation

```bash
# Start the dev server
npm run dev

# In another terminal, check the build
npm run build
```

Visit [http://localhost:3000](http://localhost:3000) to confirm everything works.

## Database Setup

### Understanding Database Branching

Neon Postgres supports database branching, similar to Git:

- **Main Branch**: Production data
- **Development Branch**: Your personal dev environment
- **Preview Branches**: Created automatically for each PR

### Getting Database Access

1. **Get invited to the Neon project** (ask your team lead)
2. **Access the Neon Console**: [https://console.neon.tech/](https://console.neon.tech/)
3. **Create your development branch**:

   ```bash
   # From main branch in Neon console, click "Create branch"
   # Name it: dev-your-name
   ```

4. **Update your `.env.local`** with your branch's connection string

### Running Migrations (if applicable)

```bash
# Apply database migrations
npm run migrate

# Or if using a custom setup:
# npx prisma migrate dev  (if using Prisma)
# npm run hasura migrate apply  (if using Hasura migrations)
```

## Hasura Setup

### Accessing Hasura Console

Your Hasura instance is already deployed. Access it at:

```
https://your-project.hasura.app/console
```

Login with the admin secret from your `.env.local`.

### Understanding Hasura Structure

In the Hasura console, you'll find:

- **Data**: View and manage database tables
- **API**: Explore GraphQL API
- **Actions**: Custom business logic endpoints
- **Remote Schemas**: Integrate external GraphQL APIs
- **Events**: Set up event triggers
- **Permissions**: Configure role-based access

### Testing GraphQL Queries

Use the built-in GraphiQL interface:

1. Navigate to **API** tab in Hasura Console
2. Try a test query:

```graphql
query TestConnection {
  __typename
}
```

### Local Hasura (Optional)

For advanced use cases, you can run Hasura locally:

```bash
# Using Docker Compose (create docker-compose.yml)
docker-compose up -d

# Apply metadata
hasura metadata apply
```

See [Hasura Local Development](https://hasura.io/docs/latest/getting-started/docker-simple/) for details.

## Vercel Setup

### Linking Your Local Project

```bash
# Ensure Node.js is installed via nvm
nvm use 20

# Install Vercel CLI
npm i -g vercel

# Link project
vercel link

# Pull environment variables
vercel env pull .env.local
```

This automatically sets up your local environment with the correct environment variables.

### Preview Deployments

Every PR automatically gets a preview deployment:

1. Push your branch to GitHub
2. Vercel builds and deploys automatically
3. Comment on PR with preview URL

## IDE Configuration

### VS Code Recommended Settings

Create `.vscode/settings.json`:

```json
{
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "tailwindCSS.experimental.classRegex": [
    ["cva\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"],
    ["cx\\(([^)]*)\\)", "(?:'|\"|`)([^']*)(?:'|\"|`)"]
  ]
}
```

### Recommended Extensions

Install these VS Code extensions:

```bash
code --install-extension dbaeumer.vscode-eslint
code --install-extension esbenp.prettier-vscode
code --install-extension bradlc.vscode-tailwindcss
code --install-extension GraphQL.vscode-graphql
code --install-extension Prisma.prisma  # If using Prisma
```

## Testing Your Setup

### 1. Run the Development Server

```bash
npm run dev
```

Should start without errors on [http://localhost:3000](http://localhost:3000).

### 2. Test Hot Reload

1. Edit `src/app/page.tsx`
2. Save the file
3. Browser should auto-refresh with changes

### 3. Test GraphQL Connection

Create a test file `test-graphql.ts`:

```typescript
const HASURA_URL = process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!;
const ADMIN_SECRET = process.env.HASURA_ADMIN_SECRET!;

async function testConnection() {
  const response = await fetch(HASURA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": ADMIN_SECRET,
    },
    body: JSON.stringify({
      query: "query { __typename }",
    }),
  });

  const data = await response.json();
  console.log("✅ Hasura connection successful:", data);
}

testConnection();
```

Run it:

```bash
npx tsx test-graphql.ts
```

### 4. Test Build

```bash
npm run build
npm start
```

Should build and start production server successfully.

## Troubleshooting

### Module Resolution Errors

```bash
# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Database Connection Issues

- Verify `DATABASE_URL` in `.env.local`
- Check if IP is allowlisted in Neon console
- Ensure you're using the correct branch

### Hasura Connection Issues

- Verify `NEXT_PUBLIC_HASURA_GRAPHQL_URL` is correct
- Check `HASURA_ADMIN_SECRET` is valid
- Test connection directly in browser

### Port Already in Use

```bash
# Find process using port 3000
lsof -ti:3000

# Kill it
kill -9 $(lsof -ti:3000)

# Or use a different port
npm run dev -- -p 3001
```

### TypeScript Errors

```bash
# Restart TypeScript server in VS Code
# Cmd/Ctrl + Shift + P -> "TypeScript: Restart TS Server"

# Or check for errors
npm run type-check  # If script exists
npx tsc --noEmit
```

## Next Steps

Now that your environment is set up:

1. **Learn the patterns**: Read [Server Actions Guide](./server-actions.md)
2. **Understand data fetching**: Read [GraphQL & Hasura Guide](./graphql-hasura.md)
3. **See examples**: Check out [Code Examples](./examples.md)
4. **Build something**: Try creating your first feature!

## Getting Help

If you're stuck:

1. Check this documentation
2. Ask in the team chat
3. Review similar code in the codebase
4. Pair with a senior team member

---

**Ready to code?** Continue to [Server Actions](./server-actions.md) →
