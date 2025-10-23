# Code Examples

Common patterns and examples for developing features in Analysis Hub.

## Table of Contents

- [Creating Pages](#creating-pages)
- [Fetching Data](#fetching-data)
- [Forms and Mutations](#forms-and-mutations)
- [Client Components](#client-components)
- [Authentication with Clerk](#authentication-with-clerk)
- [Background Jobs](#background-jobs)
- [Error Handling](#error-handling)
- [Loading States](#loading-states)
- [Real-time Features](#real-time-features)

## Creating Pages

### Basic Page

```typescript
// app/about/page.tsx
export default function AboutPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold">About Us</h1>
      <p className="mt-4 text-lg">Welcome to Analysis Hub</p>
    </div>
  );
}
```

### Dynamic Route

```typescript
// app/users/[id]/page.tsx
interface PageProps {
  params: {
    id: string;
  };
}

export default async function UserPage({ params }: PageProps) {
  const { id } = params;

  // Fetch user data...

  return (
    <div>
      <h1>User {id}</h1>
    </div>
  );
}
```

### Page with Metadata

```typescript
// app/users/[id]/page.tsx
import { Metadata } from 'next';

interface PageProps {
  params: { id: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const user = await getUser(params.id);

  return {
    title: `${user.name} - Analysis Hub`,
    description: `Profile page for ${user.name}`,
  };
}

export default async function UserPage({ params }: PageProps) {
  const user = await getUser(params.id);

  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}
```

## Fetching Data

### Basic Data Fetching

```typescript
// app/users/page.tsx
const HASURA_URL = process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!;
const ADMIN_SECRET = process.env.HASURA_ADMIN_SECRET!;

async function getUsers() {
  const query = `
    query GetUsers {
      users(order_by: { created_at: desc }, limit: 10) {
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

  const { data } = await response.json();
  return data.users;
}

export default async function UsersPage() {
  const users = await getUsers();

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Users</h1>
      <div className="grid gap-4">
        {users.map((user) => (
          <div key={user.id} className="p-4 border rounded-lg">
            <h2 className="font-semibold">{user.name}</h2>
            <p className="text-gray-600">{user.email}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

### Data Fetching with Variables

```typescript
// lib/queries.ts
export async function getUserWithPosts(userId: string) {
  const query = `
    query GetUserWithPosts($id: Int!) {
      users_by_pk(id: $id) {
        id
        name
        email
        posts(order_by: { created_at: desc }) {
          id
          title
          content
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
      variables: { id: parseInt(userId) },
    }),
    next: { revalidate: 30 },
  });

  const { data } = await response.json();
  return data.users_by_pk;
}
```

### Parallel Data Fetching

```typescript
// app/dashboard/page.tsx
export default async function DashboardPage() {
  // Fetch in parallel
  const [users, posts, stats] = await Promise.all([
    getUsers(),
    getPosts(),
    getStats(),
  ]);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard title="Users" value={stats.userCount} />
        <StatCard title="Posts" value={stats.postCount} />
        <StatCard title="Comments" value={stats.commentCount} />
      </div>

      <div className="grid grid-cols-2 gap-8">
        <section>
          <h2 className="text-xl font-semibold mb-4">Recent Users</h2>
          <UserList users={users} />
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Recent Posts</h2>
          <PostList posts={posts} />
        </section>
      </div>
    </div>
  );
}
```

## Forms and Mutations

### Basic Form with Server Action

```typescript
// app/users/new/page.tsx
import { createUser } from './actions';

export default function NewUserPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Create User</h1>

      <form action={createUser} className="max-w-md space-y-4">
        <div>
          <label htmlFor="name" className="block font-medium mb-2">
            Name
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            className="w-full px-3 py-2 border rounded-lg"
          />
        </div>

        <div>
          <label htmlFor="email" className="block font-medium mb-2">
            Email
          </label>
          <input
            type="email"
            id="email"
            name="email"
            required
            className="w-full px-3 py-2 border rounded-lg"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
        >
          Create User
        </button>
      </form>
    </div>
  );
}
```

```typescript
// app/users/new/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const HASURA_URL = process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!;
const ADMIN_SECRET = process.env.HASURA_ADMIN_SECRET!;

export async function createUser(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;

  const mutation = `
    mutation CreateUser($name: String!, $email: String!) {
      insert_users_one(object: { name: $name, email: $email }) {
        id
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
      query: mutation,
      variables: { name, email },
    }),
  });

  const result = await response.json();

  if (result.errors) {
    throw new Error(result.errors[0].message);
  }

  revalidatePath("/users");
  redirect("/users");
}
```

### Form with Validation

```typescript
// app/users/new/actions.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

const createUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  age: z.number().min(18, "Must be at least 18 years old"),
});

export async function createUser(formData: FormData) {
  const data = {
    name: formData.get("name") as string,
    email: formData.get("email") as string,
    age: parseInt(formData.get("age") as string),
  };

  const validation = createUserSchema.safeParse(data);

  if (!validation.success) {
    return {
      success: false,
      errors: validation.error.flatten().fieldErrors,
    };
  }

  // Create user in database...
  const mutation = `
    mutation CreateUser($name: String!, $email: String!, $age: Int!) {
      insert_users_one(object: { name: $name, email: $email, age: $age }) {
        id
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
      query: mutation,
      variables: validation.data,
    }),
  });

  const result = await response.json();

  if (result.errors) {
    return {
      success: false,
      error: result.errors[0].message,
    };
  }

  revalidatePath("/users");

  return {
    success: true,
    data: result.data.insert_users_one,
  };
}
```

### Form with Client-side State

```typescript
// app/users/new/create-user-form.tsx
'use client'

import { useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { createUser } from './actions';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
    >
      {pending ? 'Creating...' : 'Create User'}
    </button>
  );
}

export default function CreateUserForm() {
  const [state, formAction] = useFormState(createUser, null);

  return (
    <form action={formAction} className="max-w-md space-y-4">
      <div>
        <label htmlFor="name" className="block font-medium mb-2">
          Name
        </label>
        <input
          type="text"
          id="name"
          name="name"
          required
          className="w-full px-3 py-2 border rounded-lg"
        />
        {state?.errors?.name && (
          <p className="text-red-500 text-sm mt-1">{state.errors.name[0]}</p>
        )}
      </div>

      <div>
        <label htmlFor="email" className="block font-medium mb-2">
          Email
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          className="w-full px-3 py-2 border rounded-lg"
        />
        {state?.errors?.email && (
          <p className="text-red-500 text-sm mt-1">{state.errors.email[0]}</p>
        )}
      </div>

      {state?.error && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg">
          {state.error}
        </div>
      )}

      {state?.success && (
        <div className="p-3 bg-green-50 text-green-700 rounded-lg">
          User created successfully!
        </div>
      )}

      <SubmitButton />
    </form>
  );
}
```

## Client Components

### Interactive Button

```typescript
// components/like-button.tsx
'use client'

import { useState } from 'react';
import { likePost } from '@/app/posts/actions';

interface LikeButtonProps {
  postId: number;
  initialLikes: number;
}

export default function LikeButton({ postId, initialLikes }: LikeButtonProps) {
  const [likes, setLikes] = useState(initialLikes);
  const [loading, setLoading] = useState(false);

  async function handleLike() {
    setLoading(true);
    const result = await likePost(postId);

    if (result.success) {
      setLikes(result.likes);
    }

    setLoading(false);
  }

  return (
    <button
      onClick={handleLike}
      disabled={loading}
      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
    >
      ❤️ {likes} {loading && '...'}
    </button>
  );
}
```

### Search Component

```typescript
// components/user-search.tsx
'use client'

import { useState, useEffect } from 'react';
import { searchUsers } from '@/app/users/actions';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

export default function UserSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const debouncedQuery = useDebouncedValue(query, 300);

  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    searchUsers(debouncedQuery)
      .then(setResults)
      .finally(() => setLoading(false));
  }, [debouncedQuery]);

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search users..."
        className="w-full px-4 py-2 border rounded-lg"
      />

      {loading && (
        <div className="absolute right-3 top-3">
          <div className="animate-spin h-5 w-5 border-2 border-blue-600 border-t-transparent rounded-full" />
        </div>
      )}

      {results.length > 0 && (
        <div className="absolute z-10 w-full mt-2 bg-white border rounded-lg shadow-lg">
          {results.map((user) => (
            <a
              key={user.id}
              href={`/users/${user.id}`}
              className="block px-4 py-2 hover:bg-gray-50"
            >
              <div className="font-medium">{user.name}</div>
              <div className="text-sm text-gray-600">{user.email}</div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
```

## Authentication with Clerk

### Protected Page

```typescript
// app/dashboard/page.tsx
import { auth, currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  const user = await currentUser();

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold">Welcome, {user?.firstName}!</h1>
      <p className="text-gray-600">{user?.emailAddresses[0].emailAddress}</p>
    </div>
  );
}
```

### Navigation with Auth

```typescript
// components/navbar.tsx
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/nextjs';
import Link from 'next/link';

export default function Navbar() {
  return (
    <nav className="border-b">
      <div className="container mx-auto flex items-center justify-between py-4 px-4">
        <Link href="/" className="text-xl font-bold">
          Analysis Hub
        </Link>

        <div className="flex items-center gap-6">
          <Link href="/dashboard">Dashboard</Link>

          <SignedOut>
            <SignInButton mode="modal">
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg">
                Sign In
              </button>
            </SignInButton>
          </SignedOut>

          <SignedIn>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
        </div>
      </div>
    </nav>
  );
}
```

### Server Action with Auth

```typescript
// app/posts/actions.ts
"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

export async function createPost(formData: FormData) {
  const { userId } = await auth();

  if (!userId) {
    return { error: "Unauthorized" };
  }

  const title = formData.get("title") as string;
  const content = formData.get("content") as string;

  const mutation = `
    mutation CreatePost($title: String!, $content: String!, $authorId: String!) {
      insert_posts_one(object: {
        title: $title,
        content: $content,
        clerk_user_id: $authorId
      }) {
        id
      }
    }
  `;

  const response = await fetch(process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": process.env.HASURA_ADMIN_SECRET!,
    },
    body: JSON.stringify({
      query: mutation,
      variables: { title, content, authorId: userId },
    }),
  });

  const result = await response.json();

  if (result.errors) {
    return { error: result.errors[0].message };
  }

  revalidatePath("/posts");
  return { success: true };
}
```

### Role-based Access

```typescript
// app/admin/page.tsx
import { auth, currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

export default async function AdminPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  const user = await currentUser();
  const role = user?.publicMetadata?.role as string;

  if (role !== 'admin') {
    redirect('/unauthorized');
  }

  return (
    <div>
      <h1>Admin Dashboard</h1>
    </div>
  );
}
```

## Error Handling

### Error Boundary

```typescript
// app/users/error.tsx
'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-md mx-auto text-center">
        <h2 className="text-2xl font-bold text-red-600 mb-4">
          Something went wrong!
        </h2>
        <p className="text-gray-600 mb-6">{error.message}</p>
        <button
          onClick={reset}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
```

### Not Found Page

```typescript
// app/users/[id]/not-found.tsx
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-md mx-auto text-center">
        <h2 className="text-2xl font-bold mb-4">User Not Found</h2>
        <p className="text-gray-600 mb-6">
          The user you're looking for doesn't exist.
        </p>
        <Link
          href="/users"
          className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Back to Users
        </Link>
      </div>
    </div>
  );
}
```

## Loading States

### Loading UI

```typescript
// app/users/loading.tsx
export default function Loading() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

### Suspense Boundaries

```typescript
// app/dashboard/page.tsx
import { Suspense } from 'react';

function UserListSkeleton() {
  return <div className="animate-pulse">Loading users...</div>;
}

function PostListSkeleton() {
  return <div className="animate-pulse">Loading posts...</div>;
}

export default function DashboardPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>

      <div className="grid grid-cols-2 gap-8">
        <Suspense fallback={<UserListSkeleton />}>
          <UserList />
        </Suspense>

        <Suspense fallback={<PostListSkeleton />}>
          <PostList />
        </Suspense>
      </div>
    </div>
  );
}
```

## Background Jobs

### Triggering a Background Job

```typescript
// app/uploads/actions.ts
"use server";

import { auth } from "@clerk/nextjs/server";
import { client } from "@/trigger/index";

export async function uploadFile(formData: FormData) {
  const { userId } = await auth();

  if (!userId) {
    return { error: "Unauthorized" };
  }

  const file = formData.get("file") as File;

  // 1. Save file metadata
  const fileId = await saveFileMetadata(file, userId);

  // 2. Trigger background processing job
  await client.sendEvent({
    name: "file.uploaded",
    payload: {
      fileId,
      fileName: file.name,
      userId,
    },
  });

  return {
    success: true,
    message: "File uploaded! Processing in background...",
  };
}
```

### Background Job Definition

```typescript
// src/trigger/jobs/process-file.ts
import { eventTrigger } from "@trigger.dev/sdk";
import { client } from "../index";

client.defineJob({
  id: "process-file",
  name: "Process Uploaded File",
  version: "0.0.1",
  trigger: eventTrigger({
    name: "file.uploaded",
  }),
  run: async (payload, io) => {
    await io.logger.info("Processing file", { payload });

    // Fetch file
    const file = await io.runTask("fetch-file", async () => {
      // Get file from database
      return { id: payload.fileId, url: "..." };
    });

    // Process file (can take hours)
    await io.runTask("process", async () => {
      // Heavy processing logic
      await new Promise((resolve) => setTimeout(resolve, 5000));
    });

    // Update status
    await io.runTask("update-status", async () => {
      // Update database
    });

    return { success: true };
  },
});
```

### Scheduled Task

```typescript
// src/trigger/jobs/daily-report.ts
import { cronTrigger } from "@trigger.dev/sdk";
import { client } from "../index";

client.defineJob({
  id: "daily-report",
  name: "Generate Daily Report",
  version: "0.0.1",
  // Run every day at 9 AM UTC
  trigger: cronTrigger({
    cron: "0 9 * * *",
  }),
  run: async (payload, io) => {
    // Fetch daily stats
    const stats = await io.runTask("fetch-stats", async () => {
      // Query database for stats
      return { users: 100, posts: 50 };
    });

    // Send report
    await io.runTask("send-report", async () => {
      // Send email, Slack notification, etc.
    });

    return { success: true, stats };
  },
});
```

## Real-time Features

### Live Update Component

```typescript
// components/live-user-count.tsx
'use client'

import { useEffect, useState } from 'react';

export default function LiveUserCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    // Poll for updates every 5 seconds
    const interval = setInterval(async () => {
      const response = await fetch('/api/user-count');
      const { count } = await response.json();
      setCount(count);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="px-4 py-2 bg-green-100 text-green-800 rounded-lg">
      {count} users online
    </div>
  );
}
```

---

**Need more help?** Check out the other guides:

- [Authentication with Clerk](./authentication-clerk.md)
- [Background Jobs with Trigger.dev](./trigger-dev.md)
- [Server Actions](./server-actions.md)
- [GraphQL & Hasura](./graphql-hasura.md)
- [Database](./database.md)
