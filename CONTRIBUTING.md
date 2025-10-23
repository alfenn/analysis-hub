# Contributing to Analysis Hub

Welcome to the team! This guide will help you make your first contribution.

## 📖 Before You Start

1. Complete the [Quickstart Guide](./docs/quickstart.md)
2. Read the [Tech Stack Overview](./docs/tech-stack.md)
3. Review [Code Examples](./docs/examples.md)

## 🔄 Development Workflow

### 1. Pick a Task

- Check the project board or backlog
- Discuss with your team lead
- Understand requirements before starting

### 2. Create a Branch

```bash
# Update main branch
git checkout main
git pull origin main

# Create feature branch
git checkout -b feature/your-feature-name
# or
git checkout -b fix/bug-description
```

**Branch naming conventions:**

- `feature/` - New features
- `fix/` - Bug fixes
- `refactor/` - Code refactoring
- `docs/` - Documentation updates

### 3. Set Up Your Database Branch

1. Go to [Neon Console](https://console.neon.tech/)
2. Create a branch from `main`: `dev-yourname-feature-name`
3. Update your `.env.local` with the new connection string
4. Apply migrations: `hasura migrate apply`

### 4. Make Your Changes

```bash
# Start dev server
npm run dev

# Make changes to code
# Test your changes locally
# Ensure no errors in console
```

**Best practices:**

- Write clean, readable code
- Follow existing code style
- Add comments for complex logic
- Test your changes thoroughly

### 5. Commit Your Changes

```bash
# Stage your changes
git add .

# Commit with a descriptive message
git commit -m "feat: add user search functionality"
# or
git commit -m "fix: resolve login redirect issue"
```

**Commit message format:**

```
type: description

[optional body]

[optional footer]
```

**Types:**

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding tests
- `chore:` - Maintenance tasks

### 6. Push Your Branch

```bash
git push origin feature/your-feature-name
```

### 7. Create a Pull Request

1. Go to GitHub repository
2. Click "New Pull Request"
3. Select your branch
4. Fill out the PR template:
   - **Description**: What does this PR do?
   - **Changes**: List of changes made
   - **Testing**: How to test the changes
   - **Screenshots**: If UI changes

**PR Template:**

```markdown
## Description

Brief description of what this PR does

## Changes

- Added user search feature
- Updated user list page
- Created search API endpoint

## Testing

1. Go to /users
2. Type in search box
3. Verify results appear

## Screenshots

[Add screenshots for UI changes]

## Checklist

- [ ] Code follows project style
- [ ] All tests pass
- [ ] No console errors
- [ ] Documentation updated
- [ ] Reviewed my own code
```

### 8. Code Review

- Address feedback from reviewers
- Make requested changes
- Push updates to your branch
- Re-request review when ready

```bash
# Make changes based on feedback
git add .
git commit -m "fix: address PR feedback"
git push origin feature/your-feature-name
```

### 9. Preview Deployment

Vercel automatically creates a preview deployment:

- Check the preview URL in the PR comments
- Test your changes in the preview environment
- Verify database migrations work correctly

### 10. Merge

Once approved:

- Ensure all checks pass ✅
- Squash and merge (usually)
- Delete your branch after merge

## 🎨 Code Style

### TypeScript

```typescript
// ✅ Good: Descriptive names, proper types
interface User {
  id: number;
  name: string;
  email: string;
}

async function getUserById(id: number): Promise<User> {
  // Implementation
}

// ❌ Bad: Unclear names, any types
async function get(x: any) {
  // Implementation
}
```

### React Components

```typescript
// ✅ Good: Clear component structure
interface UserCardProps {
  user: User;
  onEdit: (id: number) => void;
}

export default function UserCard({ user, onEdit }: UserCardProps) {
  return (
    <div className="p-4 border rounded">
      <h3>{user.name}</h3>
      <p>{user.email}</p>
      <button onClick={() => onEdit(user.id)}>Edit</button>
    </div>
  );
}
```

### File Organization

```
app/
  users/
    page.tsx              # Main page
    actions.ts            # Server actions
    user-card.tsx         # Component
    [id]/
      page.tsx            # Dynamic route
      actions.ts          # Specific actions
lib/
  utils.ts              # Utility functions
  hasura.ts             # Hasura helpers
components/
  ui/                   # Reusable UI components
    button.tsx
    input.tsx
```

## 🧪 Testing

### Manual Testing

Before creating PR:

1. Test happy path
2. Test error cases
3. Test edge cases
4. Check responsive design
5. Verify no console errors

### What to Test

- Forms submit correctly
- Data displays properly
- Error messages show
- Loading states work
- Links navigate correctly
- Mobile responsive

## 🐛 Debugging Tips

### Development Tools

```bash
# Check build errors
npm run build

# Check TypeScript errors
npx tsc --noEmit

# Check linting
npm run lint
```

### Common Issues

**Problem: Changes not showing**

```bash
# Clear Next.js cache
rm -rf .next
npm run dev
```

**Problem: GraphQL errors**

- Check Hasura console for query
- Verify permissions
- Check network tab in browser

**Problem: Environment variables not loading**

- Restart dev server
- Check `.env.local` exists
- Verify variable names

## 📝 Documentation

Update documentation when:

- Adding new features
- Changing workflows
- Creating new patterns
- Fixing common issues

Documentation locations:

- Feature docs: `docs/` directory
- API docs: Inline comments
- Component docs: Props comments
- README: High-level overview

## 🚀 Deployment

### Automatic Deployment

- **Preview**: Every PR gets a preview deployment
- **Production**: Merging to `main` deploys to production

### Manual Deployment

```bash
# Deploy preview
vercel

# Deploy production
vercel --prod
```

### Pre-deployment Checklist

- [ ] All tests pass
- [ ] No console errors
- [ ] Database migrations applied
- [ ] Environment variables set
- [ ] Build succeeds locally
- [ ] Preview deployment tested

## ❓ Getting Help

### Resources

1. **Documentation**: Check `docs/` directory first
2. **Code Examples**: Look at similar features
3. **Team Chat**: Ask questions
4. **Pair Programming**: Schedule time with senior dev

### When to Ask for Help

- After 30 minutes stuck on same issue
- Before making major architectural decisions
- When unsure about best practices
- When code review feedback is unclear

### How to Ask

Good question:

> "I'm trying to fetch user data in a Server Component. I've tried [X approach] but getting [Y error]. Here's my code: [code snippet]. Any ideas?"

## 🎯 Your First PR

Not sure where to start? Try these:

1. **Fix a typo** in documentation
2. **Add a comment** to explain complex code
3. **Update** a component style
4. **Create** a simple UI component
5. **Add** a new page

## 📚 Learning Resources

- [Next.js Docs](https://nextjs.org/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [React Docs](https://react.dev/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [GraphQL Tutorial](https://graphql.org/learn/)

## 🤝 Code of Conduct

- Be respectful and constructive
- Help others when you can
- Ask questions without fear
- Review code thoughtfully
- Share knowledge

---

**Ready to contribute?** Create your first branch and make a change! 🚀

For questions, reach out in the team chat or to your onboarding buddy.
