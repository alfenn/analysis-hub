# Database Guide (Neon Postgres)

Learn how to work with Neon Postgres in Analysis Hub.

## What is Neon?

Neon is a serverless Postgres database with unique features:

- **Serverless**: Scales to zero when not in use
- **Branching**: Create database branches like Git branches
- **Fast**: Separation of storage and compute
- **Modern**: Built for modern development workflows

## Accessing Neon Console

1. Visit [https://console.neon.tech/](https://console.neon.tech/)
2. Sign in with your team credentials
3. Select the "analysis-hub" project

## Database Structure

### Understanding Environments

| Environment | Branch      | Purpose                       |
| ----------- | ----------- | ----------------------------- |
| Production  | `main`      | Live user data                |
| Staging     | `staging`   | Pre-production testing        |
| Development | `dev-*`     | Individual developer branches |
| Preview     | `preview-*` | PR preview environments       |

### Getting Your Dev Branch

1. In Neon Console, select the project
2. Click "Branches" in the sidebar
3. Click "Create branch"
4. Name it: `dev-yourname`
5. Select `main` as the parent branch
6. Copy the connection string to your `.env.local`

```env
DATABASE_URL=postgresql://user:pass@ep-xyz.neon.tech/dbname?sslmode=require
```

## Database Schema

### Current Schema

Check the current schema in Hasura Console:

1. Go to **Data** tab
2. Explore tables in the left sidebar
3. View relationships and permissions

### Example Schema

```sql
-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  role VARCHAR(50) DEFAULT 'user',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Posts table
CREATE TABLE posts (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT,
  author_id INTEGER REFERENCES users(id),
  published BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Comments table
CREATE TABLE comments (
  id SERIAL PRIMARY KEY,
  post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
  author_id INTEGER REFERENCES users(id),
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_posts_author ON posts(author_id);
CREATE INDEX idx_comments_post ON comments(post_id);
CREATE INDEX idx_users_email ON users(email);
```

## Working with Migrations

### Understanding Migrations

Migrations are version-controlled database changes. We use Hasura to manage migrations.

### Creating a Migration

#### Option 1: Via Hasura Console (Recommended)

1. Go to Hasura Console: `https://your-project.hasura.app/console`
2. Make changes in the **Data** tab
3. Hasura automatically tracks changes
4. Export migrations:
   ```bash
   hasura migrate create "add_users_table" --from-server
   ```

#### Option 2: Write SQL Directly

```bash
# Create a new migration
hasura migrate create "add_posts_table" --sql-from-file ./migration.sql

# Or create empty migration
hasura migrate create "add_posts_table"
```

Edit the migration file:

```sql
-- up.sql
CREATE TABLE posts (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT,
  author_id INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- down.sql
DROP TABLE posts;
```

### Applying Migrations

```bash
# Apply all pending migrations
hasura migrate apply

# Apply specific version
hasura migrate apply --version 1234567890

# Rollback last migration
hasura migrate apply --down 1
```

### Best Practices for Migrations

1. **Always write reversible migrations** (up and down)
2. **Test migrations on dev branch first**
3. **One logical change per migration**
4. **Use descriptive names**: `add_user_avatar_column`, not `migration_1`
5. **Never modify applied migrations** (create new ones instead)

## Database Branching Workflow

### Feature Development Flow

```bash
# 1. Create a database branch for your feature
# (Do this in Neon Console)
Branch: dev-yourname-feature-xyz

# 2. Update your .env.local with the new branch connection string
DATABASE_URL=postgresql://...

# 3. Apply migrations to your branch
hasura migrate apply

# 4. Develop your feature
# Test with your isolated database

# 5. When ready, create PR
# Vercel will create a preview deployment
# with a preview database branch

# 6. After PR approval, merge to main
# Production database gets the migrations
```

### Preview Deployments

When you open a PR:

1. Vercel automatically creates a preview deployment
2. Neon creates a database branch from `main`
3. Preview uses isolated database
4. Test your changes without affecting others

### Resetting Your Dev Branch

If your dev branch gets out of sync:

```bash
# Option 1: Delete and recreate in Neon Console

# Option 2: Reset from main branch
# (In Neon Console)
# 1. Go to Branches
# 2. Select your branch
# 3. Click "Reset from parent"
```

## Direct Database Access

### Using psql

```bash
# Install psql (if not already installed)
# macOS:
brew install postgresql

# Linux:
sudo apt-get install postgresql-client

# Connect to your database
psql "postgresql://user:pass@ep-xyz.neon.tech/dbname?sslmode=require"

# Run queries
SELECT * FROM users;
```

### Using a GUI Client

Popular options:

- [Postico](https://eggerapps.at/postico/) (macOS)
- [pgAdmin](https://www.pgadmin.org/) (Cross-platform)
- [TablePlus](https://tableplus.com/) (Cross-platform)
- [DBeaver](https://dbeaver.io/) (Cross-platform)

Connection details from Neon Console → Connection Details.

## Common Database Tasks

### Viewing Data

```sql
-- All users
SELECT * FROM users;

-- Users with their post count
SELECT
  u.id,
  u.name,
  COUNT(p.id) as post_count
FROM users u
LEFT JOIN posts p ON p.author_id = u.id
GROUP BY u.id, u.name;

-- Recent posts with authors
SELECT
  p.id,
  p.title,
  u.name as author,
  p.created_at
FROM posts p
JOIN users u ON u.id = p.author_id
ORDER BY p.created_at DESC
LIMIT 10;
```

### Seeding Data

Create a seed file `seeds/dev_seed.sql`:

```sql
-- Insert test users
INSERT INTO users (name, email, role) VALUES
  ('Alice Developer', 'alice@example.com', 'admin'),
  ('Bob Tester', 'bob@example.com', 'user'),
  ('Charlie Designer', 'charlie@example.com', 'user');

-- Insert test posts
INSERT INTO posts (title, content, author_id, published) VALUES
  ('First Post', 'This is the first post', 1, true),
  ('Second Post', 'Another post here', 2, true),
  ('Draft Post', 'This is a draft', 1, false);
```

Apply seed:

```bash
psql "$DATABASE_URL" < seeds/dev_seed.sql
```

### Backing Up Data

```bash
# Backup entire database
pg_dump "$DATABASE_URL" > backup.sql

# Backup specific tables
pg_dump "$DATABASE_URL" -t users -t posts > backup.sql

# Restore from backup
psql "$DATABASE_URL" < backup.sql
```

## Performance Optimization

### Adding Indexes

```sql
-- Index for frequent lookups
CREATE INDEX idx_users_email ON users(email);

-- Index for foreign keys
CREATE INDEX idx_posts_author_id ON posts(author_id);

-- Composite index
CREATE INDEX idx_posts_author_published ON posts(author_id, published);

-- Partial index (only published posts)
CREATE INDEX idx_posts_published ON posts(created_at) WHERE published = true;
```

### Query Optimization

```sql
-- Use EXPLAIN to see query plan
EXPLAIN ANALYZE
SELECT * FROM posts WHERE author_id = 1;

-- Check slow queries
SELECT
  query,
  calls,
  total_time,
  mean_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

### Connection Pooling

Neon provides built-in connection pooling. Use the pooled connection string for serverless functions:

```env
# Regular connection (for long-lived connections)
DATABASE_URL=postgresql://user:pass@ep-xyz.neon.tech/dbname

# Pooled connection (for serverless functions)
DATABASE_URL=postgresql://user:pass@ep-xyz-pooler.neon.tech/dbname
```

## Monitoring

### Database Metrics

In Neon Console:

1. Go to **Monitoring** tab
2. View:
   - Connection count
   - Query latency
   - Storage usage
   - Compute time

### Setting Up Alerts

1. Go to **Settings** → **Integrations**
2. Configure alerts for:
   - High connection count
   - Storage approaching limit
   - Long-running queries

## Troubleshooting

### Connection Issues

```bash
# Test connection
psql "$DATABASE_URL" -c "SELECT 1"

# Check if database is sleeping (serverless)
# Wait 1-2 seconds for wake up

# Verify connection string format
# Should include ?sslmode=require
```

### Too Many Connections

```typescript
// Use connection pooling in serverless
const DATABASE_URL = process.env.DATABASE_POOLED_URL;

// Or limit concurrent connections
// In Next.js, prefer using Hasura instead of direct DB connections
```

### Slow Queries

```sql
-- Find slow queries
SELECT
  query,
  mean_exec_time,
  calls
FROM pg_stat_statements
WHERE mean_exec_time > 1000  -- More than 1 second
ORDER BY mean_exec_time DESC;

-- Check missing indexes
SELECT
  schemaname,
  tablename,
  attname,
  n_distinct,
  correlation
FROM pg_stats
WHERE schemaname = 'public'
  AND n_distinct < -0.1  -- High cardinality
  AND correlation < 0.1; -- Could benefit from index
```

### Migration Conflicts

```bash
# Check migration status
hasura migrate status

# Rollback problematic migration
hasura migrate apply --down 1

# Squash migrations (advanced)
hasura migrate squash --from <version>
```

## Best Practices

### ✅ Do's

1. **Use database branches for features**
2. **Always add indexes for foreign keys**
3. **Use pooled connections for serverless**
4. **Write reversible migrations**
5. **Test migrations on dev branches first**

### ❌ Don'ts

1. **Don't commit connection strings to git**
2. **Don't modify applied migrations**
3. **Don't use production data in dev**
4. **Don't create too many connections**
5. **Don't skip migrations when deploying**

## Resources

- [Neon Documentation](https://neon.tech/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Hasura Migrations](https://hasura.io/docs/latest/migrations-metadata-seeds/overview/)

---

**Next**: Learn about [deployment](./deployment.md) →
