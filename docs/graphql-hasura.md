# GraphQL & Hasura Integration Guide

Learn how to work with GraphQL and Hasura in Analysis Hub.

## Overview

Hasura provides an instant GraphQL API on top of your Neon Postgres database. This guide covers:

- Understanding the generated API
- Querying data in Server Components
- Mutations via Server Actions
- Subscriptions for real-time data
- Managing permissions

## Accessing Hasura Console

Your Hasura console is at: `https://your-project.hasura.app/console`

Login with your admin secret from `.env.local`.

## Understanding the GraphQL API

### Auto-generated Queries

For every table, Hasura generates:

```graphql
# Get multiple rows
users(
  where: UserBoolExp
  order_by: [UserOrderBy!]
  limit: Int
  offset: Int
)

# Get single row by primary key
users_by_pk(id: Int!)

# Aggregations
users_aggregate(
  where: UserBoolExp
)
```

### Auto-generated Mutations

```graphql
# Insert one
insert_users_one(object: UsersInsertInput!)

# Insert multiple
insert_users(objects: [UsersInsertInput!]!)

# Update by primary key
update_users_by_pk(
  pk_columns: UsersPkColumnsInput!
  _set: UsersSetInput
)

# Update with where clause
update_users(
  where: UsersBoolExp!
  _set: UsersSetInput
)

# Delete by primary key
delete_users_by_pk(id: Int!)

# Delete with where clause
delete_users(where: UsersBoolExp!)
```

### Relationships

If your database has foreign keys, Hasura auto-generates relationships:

```graphql
query GetUserWithPosts {
  users_by_pk(id: 1) {
    id
    name
    posts {
      # One-to-many relationship
      id
      title
      created_at
    }
  }
}

query GetPostWithAuthor {
  posts_by_pk(id: 1) {
    id
    title
    author {
      # Many-to-one relationship
      id
      name
    }
  }
}
```

## Querying Data in Server Components

### Basic Query

```typescript
// app/users/page.tsx
import { Suspense } from 'react';

const HASURA_URL = process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!;
const ADMIN_SECRET = process.env.HASURA_ADMIN_SECRET!;

async function getUsers() {
  const query = `
    query GetUsers {
      users(order_by: { created_at: desc }) {
        id
        name
        email
        created_at
      }
    }
  `;

  const response = await fetch(HASURA_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': ADMIN_SECRET,
    },
    body: JSON.stringify({ query }),
    next: { revalidate: 60 }, // Cache for 60 seconds
  });

  const { data, errors } = await response.json();

  if (errors) {
    throw new Error(errors[0].message);
  }

  return data.users;
}

export default async function UsersPage() {
  const users = await getUsers();

  return (
    <div>
      <h1>Users</h1>
      <ul>
        {users.map(user => (
          <li key={user.id}>
            {user.name} - {user.email}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### Query with Variables

```typescript
async function getUser(id: string) {
  const query = `
    query GetUser($id: Int!) {
      users_by_pk(id: $id) {
        id
        name
        email
        posts {
          id
          title
          created_at
        }
      }
    }
  `;

  const response = await fetch(HASURA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": ADMIN_SECRET,
    },
    body: JSON.stringify({
      query,
      variables: { id: parseInt(id) },
    }),
  });

  const { data, errors } = await response.json();

  if (errors) {
    throw new Error(errors[0].message);
  }

  return data.users_by_pk;
}

// In component
export default async function UserPage({ params }) {
  const user = await getUser(params.id);
  // Render user...
}
```

### Complex Filtering

```typescript
async function searchUsers(searchTerm: string) {
  const query = `
    query SearchUsers($search: String!) {
      users(
        where: {
          _or: [
            { name: { _ilike: $search } }
            { email: { _ilike: $search } }
          ]
        }
        order_by: { created_at: desc }
        limit: 10
      ) {
        id
        name
        email
      }
    }
  `;

  const response = await fetch(HASURA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": ADMIN_SECRET,
    },
    body: JSON.stringify({
      query,
      variables: { search: `%${searchTerm}%` },
    }),
  });

  const { data } = await response.json();
  return data.users;
}
```

### Aggregations

```typescript
async function getUserStats() {
  const query = `
    query GetUserStats {
      users_aggregate {
        aggregate {
          count
          avg {
            age
          }
        }
      }
      
      posts_aggregate {
        aggregate {
          count
        }
      }
    }
  `;

  const response = await fetch(HASURA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": ADMIN_SECRET,
    },
    body: JSON.stringify({ query }),
  });

  const { data } = await response.json();

  return {
    userCount: data.users_aggregate.aggregate.count,
    averageAge: data.users_aggregate.aggregate.avg.age,
    postCount: data.posts_aggregate.aggregate.count,
  };
}
```

## Mutations via Server Actions

See the [Server Actions Guide](./server-actions.md) for detailed mutation examples.

### Quick Reference

```typescript
// actions.ts
"use server";

import { revalidatePath } from "next/cache";

const HASURA_URL = process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!;
const ADMIN_SECRET = process.env.HASURA_ADMIN_SECRET!;

export async function createUser(data: { name: string; email: string }) {
  const mutation = `
    mutation CreateUser($name: String!, $email: String!) {
      insert_users_one(object: { name: $name, email: $email }) {
        id
        name
        email
      }
    }
  `;

  const response = await fetch(HASURA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": ADMIN_SECRET,
    },
    body: JSON.stringify({ query: mutation, variables: data }),
  });

  const result = await response.json();

  if (result.errors) {
    return { success: false, error: result.errors[0].message };
  }

  revalidatePath("/users");

  return {
    success: true,
    data: result.data.insert_users_one,
  };
}
```

## Real-time Subscriptions

### Using Subscriptions in Client Components

```typescript
'use client'

import { useEffect, useState } from 'react';

export default function LiveUserCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const ws = new WebSocket(
      'wss://your-project.hasura.app/v1/graphql',
      'graphql-ws'
    );

    ws.onopen = () => {
      // Connection init
      ws.send(JSON.stringify({
        type: 'connection_init',
        payload: {
          headers: {
            'x-hasura-admin-secret': process.env.NEXT_PUBLIC_HASURA_ADMIN_SECRET,
          },
        },
      }));

      // Start subscription
      ws.send(JSON.stringify({
        id: '1',
        type: 'start',
        payload: {
          query: `
            subscription {
              users_aggregate {
                aggregate {
                  count
                }
              }
            }
          `,
        },
      }));
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'data') {
        setCount(message.payload.data.users_aggregate.aggregate.count);
      }
    };

    return () => ws.close();
  }, []);

  return <div>Live User Count: {count}</div>;
}
```

### Better: Using a GraphQL Client

For production, use a GraphQL client like `urql` or `apollo-client`:

```bash
npm install @urql/next urql graphql
```

```typescript
// lib/urql.ts
import {
  cacheExchange,
  createClient,
  fetchExchange,
  subscriptionExchange,
} from "@urql/core";
import { createClient as createWSClient } from "graphql-ws";

const wsClient = createWSClient({
  url: "wss://your-project.hasura.app/v1/graphql",
  connectionParams: {
    headers: {
      "x-hasura-admin-secret": process.env.NEXT_PUBLIC_HASURA_ADMIN_SECRET,
    },
  },
});

export const urqlClient = createClient({
  url: process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!,
  exchanges: [
    cacheExchange,
    fetchExchange,
    subscriptionExchange({
      forwardSubscription: (operation) => ({
        subscribe: (sink) => ({
          unsubscribe: wsClient.subscribe(operation, sink),
        }),
      }),
    }),
  ],
});
```

## Permissions & Security

### Setting Up Permissions

In Hasura Console:

1. Go to **Data** → Select Table → **Permissions**
2. Add roles (e.g., `user`, `admin`, `anonymous`)
3. Configure insert/select/update/delete permissions

### Example: User Role Permissions

**Select Permission:**

```json
{
  "id": { "_eq": "X-Hasura-User-Id" }
}
```

Users can only see their own data.

**Insert Permission:**

```json
{
  "author_id": { "_eq": "X-Hasura-User-Id" }
}
```

Users can only insert data where they are the author.

### Using Permissions in Server Actions

```typescript
"use server";

import { cookies } from "next/headers";

async function getSessionToken() {
  return cookies().get("session")?.value;
}

export async function getUserData() {
  const sessionToken = await getSessionToken();

  const query = `
    query GetUserData {
      users {
        id
        name
        email
      }
    }
  `;

  const response = await fetch(HASURA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Use session token instead of admin secret
      Authorization: `Bearer ${sessionToken}`,
      // Hasura will use these headers for permission checks
      "X-Hasura-Role": "user",
      "X-Hasura-User-Id": "123", // From decoded token
    },
    body: JSON.stringify({ query }),
  });

  const { data } = await response.json();
  return data.users;
}
```

## Helper Functions

### Create a Typed Hasura Client

```typescript
// lib/hasura.ts
"use server";

const HASURA_URL = process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!;
const ADMIN_SECRET = process.env.HASURA_ADMIN_SECRET!;

interface HasuraResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

export async function hasuraQuery<T>(
  query: string,
  variables?: Record<string, any>,
  options?: {
    headers?: Record<string, string>;
    cache?: RequestCache;
    revalidate?: number;
  }
): Promise<T> {
  const response = await fetch(HASURA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": ADMIN_SECRET,
      ...options?.headers,
    },
    body: JSON.stringify({ query, variables }),
    cache: options?.cache,
    next: options?.revalidate ? { revalidate: options.revalidate } : undefined,
  });

  const result: HasuraResponse<T> = await response.json();

  if (result.errors) {
    throw new Error(result.errors[0].message);
  }

  if (!result.data) {
    throw new Error("No data returned from Hasura");
  }

  return result.data;
}

export async function hasuraMutation<T>(
  mutation: string,
  variables?: Record<string, any>
): Promise<T> {
  return hasuraQuery<T>(mutation, variables, { cache: "no-store" });
}
```

### Usage

```typescript
// app/users/page.tsx
import { hasuraQuery } from '@/lib/hasura';

interface User {
  id: number;
  name: string;
  email: string;
}

interface UsersData {
  users: User[];
}

async function getUsers() {
  return hasuraQuery<UsersData>(
    `
      query GetUsers {
        users {
          id
          name
          email
        }
      }
    `,
    {},
    { revalidate: 60 }
  );
}

export default async function UsersPage() {
  const { users } = await getUsers();

  // users is fully typed!
  return (
    <ul>
      {users.map(user => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

## Best Practices

### ✅ Do's

1. **Use variables for dynamic queries**

   ```typescript
   variables: {
     id: userId;
   }
   ```

2. **Leverage relationships**

   ```graphql
   users {
     posts { title }
   }
   ```

3. **Select only needed fields**

   ```graphql
   users { id name }  # Not users { * }
   ```

4. **Use aggregations for counts**

   ```graphql
   users_aggregate { aggregate { count } }
   ```

5. **Set appropriate cache strategies**
   ```typescript
   {
     revalidate: 60;
   } // Revalidate every 60 seconds
   ```

### ❌ Don'ts

1. **Don't fetch unnecessary data**

   ```graphql
   # ❌ Bad
   users { id name email posts { ... } }

   # ✅ Good (if only need names)
   users { id name }
   ```

2. **Don't use admin secret in client code**

   ```typescript
   // ❌ Never do this in Client Components
   'x-hasura-admin-secret': process.env.HASURA_ADMIN_SECRET
   ```

3. **Don't skip error handling**
   ```typescript
   if (result.errors) {
     throw new Error(result.errors[0].message);
   }
   ```

## Testing Queries

Use Hasura Console's GraphiQL interface:

1. Navigate to **API** tab
2. Write your query
3. Add variables in the bottom panel
4. Click "Play" to execute
5. Copy the working query to your code

---

**Next**: Learn about [database management](./database.md) →
