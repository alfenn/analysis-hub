# Quickstart Guide

Get Analysis Hub running on your machine in 5 minutes!

## Prerequisites

Before you begin, ensure you have:

- **nvm (Node Version Manager)** - Recommended for managing Node.js versions

  ```bash
  # macOS/Linux
  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

  # Then install Node.js 20
  nvm install 20
  nvm use 20
  ```

  Or install **Node.js 20.x** directly from [nodejs.org](https://nodejs.org/)

- **npm** (automatically comes with Node.js)
- **Git** ([Download](https://git-scm.com/))
- A code editor (we recommend [VS Code](https://code.visualstudio.com/))

## Step 1: Clone the Repository

```bash
git clone <repository-url>
cd analysis-hub
```

## Step 2: Install Dependencies

```bash
npm install
```

This will install all required packages including Next.js, React, TypeScript, and Tailwind CSS.

## Step 3: Set Up Environment Variables

### Option A: Use Vercel CLI (Recommended)

```bash
# Install Vercel CLI
npm install -g vercel

# Login and link project
vercel link

# Pull environment variables automatically
vercel env pull .env.local
```

### Option B: Manual Setup

Create a `.env.local` file in the project root:

```bash
touch .env.local
```

Copy the template from [env-setup-template.md](./env-setup-template.md) and add your values (get credentials from your team lead).

> **Note**: Never commit `.env.local` to version control. It's already in `.gitignore`.

## Step 4: Start the Development Server

```bash
npm run dev
```

The app will start at [http://localhost:3000](http://localhost:3000)

## Step 5: Verify the Setup

1. Open your browser to [http://localhost:3000](http://localhost:3000)
2. You should see the Analysis Hub homepage
3. Hot reload is enabled - any changes you make will appear automatically

## Make Your First Change

Let's verify everything works by making a simple change:

1. Open `src/app/page.tsx`
2. Find the heading text (around line 16-18)
3. Change it to something like "Welcome to Analysis Hub!"
4. Save the file
5. Your browser should automatically refresh with the new text

## Next Steps

Now that you're up and running:

1. **Understand the stack**: Read the [Tech Stack Overview](./tech-stack.md)
2. **Complete setup**: Follow the [Development Setup](./setup.md) for database and API access
3. **Learn patterns**: Review [Code Examples](./examples.md)
4. **Build features**: Check out [Server Actions](./server-actions.md) and [GraphQL](./graphql-hasura.md)

## Common Issues

### Port 3000 is already in use

If you see an error about port 3000, either:

- Stop the other process using port 3000
- Run on a different port: `npm run dev -- -p 3001`

### Module not found errors

Try deleting `node_modules` and reinstalling:

```bash
rm -rf node_modules package-lock.json
npm install
```

### Environment variables not loading

Make sure:

- Your `.env.local` file is in the project root (same level as `package.json`)
- You've restarted the dev server after adding/changing environment variables
- Variable names for client-side use start with `NEXT_PUBLIC_`

## Getting Help

If you're still having issues:

1. Check the [Development Setup](./setup.md) guide
2. Ask in the team chat
3. Reach out to a senior team member

---

**Ready to dive deeper?** Continue to [Development Setup](./setup.md) →
