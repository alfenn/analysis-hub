# Deployment Guide

Learn how to deploy Analysis Hub to Vercel and manage production environments.

## Overview

Analysis Hub uses Vercel for deployment with automatic deployments on every push. This guide covers:

- Setting up Vercel integration
- Environment management
- Preview deployments
- Production deployments
- Troubleshooting

## Initial Vercel Setup

### 1. Install Vercel CLI

```bash
# Ensure Node.js is installed via nvm
nvm use 20

# Install Vercel CLI globally
npm install -g vercel
```

### 2. Login to Vercel

```bash
vercel login
```

Follow the prompts to authenticate.

### 3. Link Your Project

```bash
# In your project directory
vercel link

# Follow the prompts:
# - Link to existing project? Yes
# - Select your project
# - Link to production? Yes
```

### 4. Pull Environment Variables

```bash
vercel env pull .env.local
```

This downloads all environment variables to your local `.env.local`.

## Vercel Dashboard

Access your project at: [https://vercel.com/dashboard](https://vercel.com/dashboard)

Key sections:

- **Deployments**: View all deployments
- **Settings**: Configure project settings
- **Analytics**: View performance metrics
- **Logs**: Debug production issues

## Environment Variables

### Setting Environment Variables

#### Via Vercel Dashboard

1. Go to **Settings** → **Environment Variables**
2. Add variables:
   - `NEXT_PUBLIC_HASURA_GRAPHQL_URL`
   - `HASURA_ADMIN_SECRET`
   - `DATABASE_URL`
   - Any other secrets

3. Choose environments:
   - **Production**: Live site
   - **Preview**: PR deployments
   - **Development**: Local development

#### Via Vercel CLI

```bash
# Add production variable
vercel env add HASURA_ADMIN_SECRET production

# Add preview variable
vercel env add HASURA_ADMIN_SECRET preview

# Add development variable
vercel env add HASURA_ADMIN_SECRET development
```

### Environment Variable Best Practices

1. **Use `NEXT_PUBLIC_` prefix for client-side variables**

   ```env
   NEXT_PUBLIC_API_URL=https://api.example.com
   ```

2. **Never commit secrets to git**
   - Add `.env*.local` to `.gitignore`
   - Use Vercel's environment variables

3. **Different values per environment**
   ```
   Production:  HASURA_URL=https://prod.hasura.app
   Preview:     HASURA_URL=https://preview.hasura.app
   Development: HASURA_URL=https://dev.hasura.app
   ```

## Deployment Workflows

### Automatic Deployments

#### Production Deployment

```bash
# Merge PR to main branch
git checkout main
git merge feature-branch
git push origin main
```

Vercel automatically:

1. Detects the push
2. Runs build (`npm run build`)
3. Deploys to production
4. Updates your custom domain

#### Preview Deployment

```bash
# Create feature branch
git checkout -b feature-new-feature

# Make changes and push
git push origin feature-new-feature

# Create PR on GitHub
```

Vercel automatically:

1. Creates a preview deployment
2. Comments on PR with preview URL
3. Updates on every push to the branch
4. Creates isolated database branch (if configured)

### Manual Deployment

```bash
# Deploy to preview
vercel

# Deploy to production
vercel --prod
```

## Deployment Configuration

### vercel.json

Create `vercel.json` for advanced configuration:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "nextjs",
  "regions": ["iad1"],
  "env": {
    "NEXT_PUBLIC_APP_NAME": "Analysis Hub"
  },
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        }
      ]
    }
  ]
}
```

### Build Settings

In Vercel Dashboard → **Settings** → **Build & Development Settings**:

```
Build Command:        npm run build
Output Directory:     .next
Install Command:      npm install
Development Command:  npm run dev
```

## Custom Domains

### Adding a Custom Domain

1. Go to **Settings** → **Domains**
2. Add your domain (e.g., `analysis-hub.com`)
3. Follow DNS configuration instructions
4. Vercel automatically provisions SSL

### DNS Configuration

For `analysis-hub.com`:

```
Type    Name    Value
A       @       76.76.21.21
CNAME   www     cname.vercel-dns.com
```

Vercel will guide you through this in the dashboard.

### Redirects

Configure redirects in `vercel.json`:

```json
{
  "redirects": [
    {
      "source": "/old-page",
      "destination": "/new-page",
      "permanent": true
    },
    {
      "source": "/blog/:slug",
      "destination": "/posts/:slug",
      "permanent": false
    }
  ]
}
```

## Pre-deployment Checklist

Before deploying to production:

- [ ] All tests pass locally
- [ ] Code reviewed and approved
- [ ] Environment variables configured
- [ ] Database migrations tested
- [ ] No console errors
- [ ] Build succeeds locally (`npm run build`)
- [ ] Lighthouse scores acceptable
- [ ] Error tracking configured (Sentry, etc.)

## Database Migrations on Deploy

### Automatic Migration Strategy

Add to `package.json`:

```json
{
  "scripts": {
    "build": "npm run migrate && next build",
    "migrate": "hasura migrate apply --endpoint $NEXT_PUBLIC_HASURA_GRAPHQL_URL --admin-secret $HASURA_ADMIN_SECRET"
  }
}
```

### Manual Migration Strategy (Recommended)

1. **Before deploying**:

   ```bash
   # Apply migrations to production Hasura
   hasura migrate apply --endpoint https://prod.hasura.app/v1/graphql
   ```

2. **Then deploy**:
   ```bash
   git push origin main
   ```

This ensures migrations run before code changes.

## Monitoring Deployments

### Deployment Status

Check deployment status:

```bash
vercel ls
```

View logs:

```bash
vercel logs <deployment-url>
```

### Real-time Logs

In Vercel Dashboard:

1. Go to **Deployments**
2. Click on a deployment
3. View **Build Logs** or **Function Logs**

### Build Logs

```bash
# View build output
vercel logs --follow
```

## Rollback

### Quick Rollback

1. Go to **Deployments** in Vercel Dashboard
2. Find the last working deployment
3. Click the three dots (•••)
4. Click **Promote to Production**

### Via CLI

```bash
# List recent deployments
vercel ls

# Rollback to specific deployment
vercel rollback <deployment-url>
```

### Via Git

```bash
# Revert the commit
git revert HEAD
git push origin main

# Vercel will deploy the reverted version
```

## Performance Optimization

### Caching Strategy

```typescript
// app/users/page.tsx
export const revalidate = 60; // Revalidate every 60 seconds

async function getUsers() {
  const res = await fetch(HASURA_URL, {
    next: { revalidate: 60 },
  });
  return res.json();
}
```

### Static Generation

```typescript
// Generate static pages at build time
export async function generateStaticParams() {
  const posts = await getAllPosts();

  return posts.map((post) => ({
    id: post.id.toString(),
  }));
}
```

### Image Optimization

Use Next.js Image component:

```typescript
import Image from 'next/image';

<Image
  src="/hero.jpg"
  alt="Hero"
  width={1200}
  height={600}
  priority
/>
```

## Analytics & Monitoring

### Vercel Analytics

Enable in Vercel Dashboard → **Analytics**:

- Real User Monitoring (RUM)
- Web Vitals
- Traffic insights

### Error Tracking

Install Sentry:

```bash
npm install @sentry/nextjs
```

Configure:

```javascript
// sentry.client.config.js
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.VERCEL_ENV,
  tracesSampleRate: 1.0,
});
```

## Troubleshooting

### Build Failures

**Check Build Logs:**

1. Go to failed deployment
2. Click **Build Logs**
3. Look for error messages

**Common issues:**

- Missing environment variables
- TypeScript errors
- Dependency issues
- Out of memory

**Solutions:**

```bash
# Clear build cache
vercel --force

# Check locally
npm run build

# Update dependencies
npm update
```

### Environment Variable Issues

```bash
# Verify variables are set
vercel env ls

# Pull latest variables
vercel env pull

# Test locally with production env
vercel dev
```

### Deployment Hanging

```bash
# Cancel deployment
vercel cancel <deployment-id>

# Retry
vercel --prod
```

### 404 Errors After Deploy

- Check `outputDirectory` in settings
- Verify routes in `app/` directory
- Check for client-side routing issues

### Function Timeout

Default timeout: 10 seconds (Hobby), 60 seconds (Pro)

Optimize:

- Reduce API calls
- Implement caching
- Use edge functions for simple logic

## Preview Branches Strategy

### Feature Branch Workflow

```
main (production)
  ├── staging (preview)
  │     └── feature-x (preview)
  └── feature-y (preview)
```

Each branch gets:

- Unique preview URL
- Isolated database (if configured)
- Own environment variables

### Configuring Preview Branches

In `vercel.json`:

```json
{
  "git": {
    "deploymentEnabled": {
      "main": true,
      "staging": true,
      "feature/*": true
    }
  }
}
```

## Production Best Practices

### ✅ Do's

1. **Test in preview before production**
2. **Use environment-specific configs**
3. **Monitor deployment logs**
4. **Set up error tracking**
5. **Keep dependencies updated**
6. **Use semantic versioning for releases**

### ❌ Don'ts

1. **Don't skip preview deployments**
2. **Don't deploy broken builds**
3. **Don't commit secrets**
4. **Don't ignore build warnings**
5. **Don't deploy without testing**

## CI/CD Integration

### GitHub Actions (Optional)

Create `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main, staging]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "20"

      - name: Install dependencies
        run: npm ci

      - name: Run linter
        run: npm run lint

      - name: Type check
        run: npx tsc --noEmit

      - name: Build
        run: npm run build
```

Vercel will still handle deployment, but GitHub Actions runs additional checks.

## Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment](https://nextjs.org/docs/app/building-your-application/deploying)
- [Vercel CLI Reference](https://vercel.com/docs/cli)

---

**Related**: Check [Setup Guide](./setup.md) for development environment →
