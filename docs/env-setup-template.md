# Environment Variables Template

Copy this template to create your `.env.local` file in the project root.

## How to Use

1. Create a new file called `.env.local` in the project root (same level as `package.json`)
2. Copy the template below
3. Replace the placeholder values with your actual credentials
4. Ask your team lead for the actual values

## Template

```env
# ==================================
# Clerk Authentication
# ==================================
# Get these from clerk.com dashboard
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Clerk URLs
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/onboarding

# Clerk Webhook (for syncing users to database)
CLERK_WEBHOOK_SECRET=whsec_...

# ==================================
# Hasura Configuration
# ==================================
# Your Hasura GraphQL endpoint
NEXT_PUBLIC_HASURA_GRAPHQL_URL=https://your-project.hasura.app/v1/graphql

# Hasura admin secret (keep this secret!)
HASURA_ADMIN_SECRET=your-hasura-admin-secret

# ==================================
# Database Configuration
# ==================================
# Neon Postgres connection string
# Usually not needed as Hasura handles the DB connection
# Only required for direct database access or migrations
DATABASE_URL=postgresql://user:password@ep-xyz.neon.tech/dbname?sslmode=require

# ==================================
# Trigger.dev Configuration
# ==================================
# Get these from trigger.dev dashboard
TRIGGER_SECRET_KEY=tr_dev_...
NEXT_PUBLIC_TRIGGER_PUBLIC_KEY=pk_dev_...
TRIGGER_API_URL=https://api.trigger.dev

# ==================================
# Next.js Configuration
# ==================================
# The URL of your application
NEXT_PUBLIC_APP_URL=http://localhost:3000

# ==================================
# Monitoring & Analytics (Optional)
# ==================================
# NEXT_PUBLIC_SENTRY_DSN=your-sentry-dsn
# VERCEL_ANALYTICS_ID=your-analytics-id
```

## Quick Setup Command

```bash
# Create .env.local file
touch .env.local

# Open in your editor
code .env.local  # VS Code
# or
nano .env.local  # Terminal editor
```

## Important Notes

1. **Never commit `.env.local` to git** - It's already in `.gitignore`
2. **Prefix with `NEXT_PUBLIC_`** for client-accessible variables
3. **Restart dev server** after changing environment variables
4. **Use Vercel CLI** to pull variables: `vercel env pull`

## Getting Credentials

Ask your team lead or check your team's password manager for:

- Hasura endpoint and admin secret
- Neon database connection strings
- Any other API keys or secrets

## Vercel CLI Method (Recommended)

If you're connected to the Vercel project:

```bash
# Ensure Node.js is installed via nvm first
nvm use 20

# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Link project
vercel link

# Pull environment variables
vercel env pull .env.local
```

This automatically populates your `.env.local` with the correct values!

## Troubleshooting

### Variables not loading?

1. Check filename is exactly `.env.local` (with the dot)
2. File is in project root (same level as `package.json`)
3. Restart your dev server
4. Variables for client use must start with `NEXT_PUBLIC_`

### Where to get values?

- **Hasura URL**: From Hasura Cloud Console
- **Admin Secret**: From Hasura project settings
- **Database URL**: From Neon Console → Connection Details
- Or use `vercel env pull` to get everything automatically
