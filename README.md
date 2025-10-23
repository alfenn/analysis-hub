# Analysis Hub

A modern data analysis platform built with Next.js, GraphQL, and serverless technologies.

## 🚀 Quick Start

```bash
# First, ensure you have Node.js 20+ installed via nvm
nvm install 20
nvm use 20

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local  # Add your credentials

# Start development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to see your app.

## 📚 Documentation

**New to the project?** Start here:

- **[📖 Full Documentation](./docs/README.md)** - Complete documentation index
- **[⚡ Quickstart Guide](./docs/quickstart.md)** - Get running in 5 minutes
- **[🛠️ Development Setup](./docs/setup.md)** - Complete environment setup
- **[💡 Code Examples](./docs/examples.md)** - Common patterns and use cases

**Tech Stack Guides:**

- **[🏗️ Tech Stack Overview](./docs/tech-stack.md)** - Understanding our technology choices
- **[🔐 Authentication (Clerk)](./docs/authentication-clerk.md)** - User authentication and management
- **[⚙️ Server Actions](./docs/server-actions.md)** - Next.js Server Actions patterns
- **[🔌 GraphQL & Hasura](./docs/graphql-hasura.md)** - API layer and data fetching
- **[🗄️ Database](./docs/database.md)** - Working with Neon Postgres
- **[⚡ Background Jobs (Trigger.dev)](./docs/trigger-dev.md)** - Long-running tasks and scheduled jobs
- **[✨ Formatting & Linting](./docs/formatting-linting.md)** - Code quality and formatting tools
- **[🚢 Deployment](./docs/deployment.md)** - Deploying to Vercel

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Authentication**: Clerk
- **API**: GraphQL via Hasura
- **Database**: Neon Postgres (Serverless)
- **Background Jobs**: Trigger.dev
- **Deployment**: Vercel
- **Data Fetching**: Server Actions
- **Code Quality**: ESLint, Prettier, Husky, lint-staged

## 🎯 Your First Task

1. Follow the [Quickstart Guide](./docs/quickstart.md) to set up your environment
2. Open `src/app/page.tsx` and make a simple change
3. See it update in your browser!
4. Review the [Code Examples](./docs/examples.md) to learn common patterns

## 📝 Common Commands

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server

# Code Quality
npm run lint         # Run ESLint
npm run lint:fix     # Run ESLint and auto-fix issues
npm run format       # Format code with Prettier
npm run format:check # Check code formatting
npm run type-check   # Run TypeScript type checking
npm run check        # Run all checks (format, lint, type-check)
```

## 🤝 Getting Help

- Check the [documentation](./docs/README.md)
- Ask in the team chat
- Pair with a senior team member

## 📄 License

Private - Analysis Hub Team
