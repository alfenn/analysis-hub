# Code Formatting and Linting Guide

This document describes the code quality tools configured in this project and how to use them.

## Table of Contents

- [Overview](#overview)
- [Tools Configured](#tools-configured)
- [Initial Setup](#initial-setup)
- [Available Commands](#available-commands)
- [Pre-commit Hooks](#pre-commit-hooks)
- [IDE Integration](#ide-integration)
- [Configuration Files](#configuration-files)
- [Troubleshooting](#troubleshooting)

## Overview

This project uses a comprehensive code quality setup to ensure consistent code style and catch potential issues early:

- **Prettier**: Code formatter for consistent style
- **ESLint**: JavaScript/TypeScript linter for code quality
- **TypeScript**: Static type checking
- **Husky**: Git hooks automation
- **lint-staged**: Run linters on staged files only

## Tools Configured

### Prettier (Code Formatter)

Prettier automatically formats your code to ensure consistent styling across the codebase. It handles:

- Indentation and spacing
- Quotes and semicolons
- Line breaks and wrapping
- Import organization

### ESLint (Linter)

ESLint analyzes your code for potential errors and enforces coding standards. It includes:

- Next.js recommended rules
- TypeScript-specific rules
- React hooks rules
- Accessibility checks

### TypeScript

TypeScript provides static type checking to catch type-related errors before runtime.

### Husky + lint-staged

Automatically runs formatters and linters on staged files before each commit, ensuring code quality standards are maintained.

## Initial Setup

When you first clone this repository, run:

```bash
npm install
```

This will:

1. Install all dependencies
2. Set up Husky git hooks automatically (via the `prepare` script)
3. Configure the pre-commit hook

## Available Commands

### Formatting

```bash
# Format all files in the project
npm run format

# Check if files are formatted correctly (without modifying)
npm run format:check
```

### Linting

```bash
# Lint all files
npm run lint

# Lint and automatically fix issues
npm run lint:fix
```

### Type Checking

```bash
# Run TypeScript type checking
npm run type-check
```

### Combined Check

```bash
# Run all checks (format check, lint, and type check)
npm run check
```

This is useful before pushing code to ensure everything passes CI checks.

## Pre-commit Hooks

### How It Works

When you commit code with `git commit`, the pre-commit hook automatically:

1. **Identifies staged files** - Only processes files you're committing
2. **Runs Prettier** - Formats your code
3. **Runs ESLint** - Checks and fixes linting issues
4. **Stages changes** - Auto-fixed files are added back to the commit

If any errors cannot be auto-fixed, the commit will be blocked until you fix them manually.

### What Gets Checked

- **TypeScript/JavaScript files** (`.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`)
  - Formatted with Prettier
  - Linted with ESLint
- **JSON, Markdown, CSS, YAML** (`.json`, `.md`, `.mdx`, `.css`, `.yml`, `.yaml`)
  - Formatted with Prettier

### Bypassing Hooks (Not Recommended)

In rare cases where you need to skip the pre-commit hook:

```bash
git commit --no-verify -m "your message"
```

⚠️ **Warning**: Only use this in exceptional circumstances, as it bypasses code quality checks.

## IDE Integration

### VS Code

Install these extensions for the best experience:

1. **Prettier - Code formatter** (`esbenp.prettier-vscode`)
2. **ESLint** (`dbaeumer.vscode-eslint`)

#### Recommended VS Code Settings

Create or update `.vscode/settings.json`:

```json
{
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  },
  "[typescript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[typescriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[javascript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[javascriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[json]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  }
}
```

### WebStorm / IntelliJ IDEA

1. Go to **Settings** → **Languages & Frameworks** → **Prettier**
2. Set Prettier package path to `node_modules/prettier`
3. Check "On save" and "On code reformat"

For ESLint:

1. Go to **Settings** → **Languages & Frameworks** → **JavaScript** → **Code Quality Tools** → **ESLint**
2. Select "Automatic ESLint configuration"
3. Check "Run eslint --fix on save"

## Configuration Files

### `.prettierrc`

Main Prettier configuration. Key settings:

- 2-space indentation
- Semicolons enabled
- Double quotes
- 80 character line width
- Unix line endings (LF)

### `.prettierignore`

Files and directories ignored by Prettier:

- `node_modules/`
- `.next/`
- Build outputs
- Generated files

### `eslint.config.mjs`

ESLint configuration using the new flat config format:

- Next.js core web vitals rules
- TypeScript-specific rules
- Prettier integration (disables conflicting rules)

### `.eslintignore`

Files and directories ignored by ESLint (similar to Prettier ignore list).

### `.lintstagedrc.js`

Configures which tools run on which file types during pre-commit:

- TypeScript/JavaScript → Prettier + ESLint
- JSON/Markdown/CSS → Prettier only

### `.husky/pre-commit`

The pre-commit git hook script that triggers lint-staged.

## Troubleshooting

### Hook Not Running

If the pre-commit hook isn't running:

```bash
# Reinstall husky hooks
npm run prepare

# Make sure the hook is executable
chmod +x .husky/pre-commit
```

### Formatting Conflicts

If you see conflicts between Prettier and ESLint:

1. Prettier should always win for formatting
2. Run `npm run format` first, then `npm run lint:fix`
3. Check that `eslint-config-prettier` is properly installed

### Slow Pre-commit Hook

If pre-commit is slow:

- lint-staged only processes staged files, not the entire project
- Consider upgrading to a newer version of Node.js
- Check if you have very large files staged

### CI/CD Checks Failing

Run this command before pushing to catch issues locally:

```bash
npm run check
```

This runs all the same checks that CI will run.

### TypeScript Errors

If you see TypeScript errors:

```bash
# Run type checking to see all errors
npm run type-check

# Make sure your tsconfig.json is properly configured
```

## Best Practices

1. **Commit frequently** - Smaller commits are faster to process
2. **Let auto-fix work** - Don't manually format if tools can do it
3. **Check before pushing** - Run `npm run check` before pushing
4. **Keep dependencies updated** - Regularly update linting tools
5. **Follow IDE integration** - Set up your IDE for the best experience

## Additional Resources

- [Prettier Documentation](https://prettier.io/docs/en/)
- [ESLint Documentation](https://eslint.org/docs/latest/)
- [Next.js ESLint Configuration](https://nextjs.org/docs/app/building-your-application/configuring/eslint)
- [Husky Documentation](https://typicode.github.io/husky/)
- [lint-staged Documentation](https://github.com/okonet/lint-staged)

## Need Help?

If you encounter issues not covered here:

1. Check the [Troubleshooting](#troubleshooting) section
2. Review the [Additional Resources](#additional-resources)
3. Ask your team or create an issue in the project repository
