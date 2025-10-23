# Next.js Server Actions Guide

Learn how to use Server Actions for handling mutations and server-side logic in Analysis Hub.

## What are Server Actions?

Server Actions are asynchronous functions that run on the server and can be called directly from Client or Server Components. They replace the need for traditional API routes for most mutations.

**Key benefits:**

- No need to create API endpoints
- Type-safe by default
- Progressive enhancement (works without JS)
- Built-in form handling
- Automatic revalidation

## Basic Syntax

### Creating a Server Action

```typescript
"use server";

export async function createUser(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;

  // Your logic here
  console.log({ name, email });

  // Revalidate cache if needed
  revalidatePath("/users");

  return { success: true };
}
```

### Using in a Component

```typescript
// app/users/page.tsx
import { createUser } from "./actions";

export default function UsersPage() {
  return (
    <form action={createUser}>
      <input name="name" required />
      <input name="email" type="email" required />
      <button type="submit">Create User</button>
    </form>
  );
}
```

## File Organization

### Recommended Structure

```
src/
  app/
    users/
      page.tsx          # User list page
      actions.ts        # User-related actions
      [id]/
        page.tsx        # User detail page
        actions.ts      # Single user actions
    dashboard/
      page.tsx
      actions.ts
  lib/
    actions/
      auth.ts          # Shared auth actions
      shared.ts        # Shared utility actions
```

### Action Files

Create an `actions.ts` file in each feature directory:

```typescript
// app/users/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createUser(formData: FormData) {
  // Implementation
}

export async function updateUser(id: string, formData: FormData) {
  // Implementation
}

export async function deleteUser(id: string) {
  // Implementation
}
```

## Integration with GraphQL/Hasura

### Example: Create User

```typescript
// app/users/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const HASURA_URL = process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!;
const ADMIN_SECRET = process.env.HASURA_ADMIN_SECRET!;

interface CreateUserInput {
  name: string;
  email: string;
  role?: string;
}

export async function createUser(data: CreateUserInput) {
  try {
    const mutation = `
      mutation CreateUser($name: String!, $email: String!, $role: String) {
        insert_users_one(object: {
          name: $name,
          email: $email,
          role: $role
        }) {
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
        query: mutation,
        variables: data,
      }),
    });

    const result = await response.json();

    if (result.errors) {
      return {
        success: false,
        error: result.errors[0].message,
      };
    }

    // Revalidate the users page cache
    revalidatePath("/users");

    return {
      success: true,
      data: result.data.insert_users_one,
    };
  } catch (error) {
    console.error("Error creating user:", error);
    return {
      success: false,
      error: "Failed to create user",
    };
  }
}
```

### Example: Update User

```typescript
// app/users/actions.ts
"use server";

import { revalidatePath } from "next/cache";

export async function updateUser(id: string, data: Partial<CreateUserInput>) {
  const mutation = `
    mutation UpdateUser($id: Int!, $set: users_set_input!) {
      update_users_by_pk(pk_columns: { id: $id }, _set: $set) {
        id
        name
        email
        updated_at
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
      variables: { id: parseInt(id), set: data },
    }),
  });

  const result = await response.json();

  if (result.errors) {
    return { success: false, error: result.errors[0].message };
  }

  // Revalidate both list and detail pages
  revalidatePath("/users");
  revalidatePath(`/users/${id}`);

  return {
    success: true,
    data: result.data.update_users_by_pk,
  };
}
```

### Example: Delete User

```typescript
// app/users/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function deleteUser(id: string) {
  const mutation = `
    mutation DeleteUser($id: Int!) {
      delete_users_by_pk(id: $id) {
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
      variables: { id: parseInt(id) },
    }),
  });

  const result = await response.json();

  if (result.errors) {
    return { success: false, error: result.errors[0].message };
  }

  revalidatePath("/users");
  redirect("/users");
}
```

## Form Handling Patterns

### Pattern 1: FormData (Traditional)

```typescript
// actions.ts
"use server";

export async function createPost(formData: FormData) {
  const title = formData.get("title") as string;
  const content = formData.get("content") as string;

  // Validation
  if (!title || title.length < 3) {
    return { error: "Title must be at least 3 characters" };
  }

  // Call Hasura...
}
```

```typescript
// Component
export default function CreatePost() {
  return (
    <form action={createPost}>
      <input name="title" required />
      <textarea name="content" required />
      <button type="submit">Create</button>
    </form>
  );
}
```

### Pattern 2: Bound Actions with useFormState

```typescript
// Component
"use client";

import { useFormState, useFormStatus } from "react-dom";
import { createPost } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending}>
      {pending ? "Creating..." : "Create Post"}
    </button>
  );
}

export default function CreatePost() {
  const [state, formAction] = useFormState(createPost, { error: null });

  return (
    <form action={formAction}>
      <input name="title" required />
      <textarea name="content" required />
      {state?.error && <p className="text-red-500">{state.error}</p>}
      <SubmitButton />
    </form>
  );
}
```

### Pattern 3: Programmatic Calls

```typescript
// Component
"use client";

import { useState } from "react";
import { createPost } from "./actions";

export default function CreatePost() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result = await createPost(formData);

    if (result.error) {
      setError(result.error);
    } else {
      // Success! Maybe redirect or show success message
      e.currentTarget.reset();
    }

    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="title" required />
      <textarea name="content" required />
      {error && <p className="text-red-500">{error}</p>}
      <button type="submit" disabled={loading}>
        {loading ? "Creating..." : "Create Post"}
      </button>
    </form>
  );
}
```

## Advanced Patterns

### With Validation (Zod)

```typescript
// actions.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

const createUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  age: z.number().min(18, "Must be at least 18"),
});

export async function createUser(formData: FormData) {
  // Parse and validate
  const data = {
    name: formData.get("name"),
    email: formData.get("email"),
    age: parseInt(formData.get("age") as string),
  };

  const validation = createUserSchema.safeParse(data);

  if (!validation.success) {
    return {
      success: false,
      errors: validation.error.flatten().fieldErrors,
    };
  }

  // Now validation.data is type-safe!
  const user = validation.data;

  // Call Hasura with validated data...

  revalidatePath("/users");
  return { success: true };
}
```

### With Authentication

```typescript
// actions.ts
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

async function getUserFromSession() {
  const sessionCookie = cookies().get("session");
  if (!sessionCookie) return null;

  // Verify session and get user...
  return user;
}

export async function createPost(formData: FormData) {
  const user = await getUserFromSession();

  if (!user) {
    redirect("/login");
  }

  const title = formData.get("title") as string;
  const content = formData.get("content") as string;

  // Create post with user.id as author...
  const mutation = `
    mutation CreatePost($title: String!, $content: String!, $author_id: Int!) {
      insert_posts_one(object: {
        title: $title,
        content: $content,
        author_id: $author_id
      }) {
        id
      }
    }
  `;

  // Call Hasura...
}
```

### Optimistic Updates

```typescript
// Component
"use client";

import { useOptimistic } from "react";
import { toggleTodoComplete } from "./actions";

export default function TodoList({ todos }) {
  const [optimisticTodos, addOptimisticTodo] = useOptimistic(
    todos,
    (state, updatedTodo) => {
      return state.map((todo) =>
        todo.id === updatedTodo.id ? updatedTodo : todo
      );
    }
  );

  async function handleToggle(todo) {
    // Update UI immediately
    addOptimisticTodo({ ...todo, completed: !todo.completed });

    // Update server
    await toggleTodoComplete(todo.id);
  }

  return (
    <ul>
      {optimisticTodos.map((todo) => (
        <li key={todo.id}>
          <input
            type="checkbox"
            checked={todo.completed}
            onChange={() => handleToggle(todo)}
          />
          {todo.title}
        </li>
      ))}
    </ul>
  );
}
```

## Best Practices

### ✅ Do's

1. **Always use `'use server'` directive**

   ```typescript
   "use server";
   ```

2. **Return structured responses**

   ```typescript
   return { success: true, data: result };
   // or
   return { success: false, error: "Error message" };
   ```

3. **Validate input**

   ```typescript
   const validation = schema.safeParse(data);
   if (!validation.success) return { errors: validation.error };
   ```

4. **Revalidate cache after mutations**

   ```typescript
   revalidatePath("/users");
   revalidatePath("/dashboard");
   ```

5. **Use TypeScript for type safety**
   ```typescript
   interface CreateUserInput {
     name: string;
     email: string;
   }
   export async function createUser(data: CreateUserInput) {}
   ```

### ❌ Don'ts

1. **Don't expose sensitive credentials**

   ```typescript
   // ❌ Bad
   export async function getAdminSecret() {
     return process.env.HASURA_ADMIN_SECRET;
   }
   ```

2. **Don't skip validation**

   ```typescript
   // ❌ Bad
   export async function createUser(data: any) {
     // Directly using unvalidated data
   }
   ```

3. **Don't forget error handling**

   ```typescript
   // ❌ Bad
   export async function createUser(data) {
     const result = await fetch(...);
     return result.json(); // What if it fails?
   }
   ```

4. **Don't perform long operations without feedback**
   ```typescript
   // Use loading states, progress indicators, etc.
   ```

## Common Patterns

### Create Helper Functions

```typescript
// lib/hasura.ts
"use server";

const HASURA_URL = process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!;
const ADMIN_SECRET = process.env.HASURA_ADMIN_SECRET!;

export async function hasuraQuery(query: string, variables: any = {}) {
  const response = await fetch(HASURA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": ADMIN_SECRET,
    },
    body: JSON.stringify({ query, variables }),
  });

  const result = await response.json();

  if (result.errors) {
    throw new Error(result.errors[0].message);
  }

  return result.data;
}
```

Then use it in actions:

```typescript
// app/users/actions.ts
"use server";

import { hasuraQuery } from "@/lib/hasura";
import { revalidatePath } from "next/cache";

export async function createUser(data: CreateUserInput) {
  try {
    const result = await hasuraQuery(
      `
      mutation CreateUser($name: String!, $email: String!) {
        insert_users_one(object: { name: $name, email: $email }) {
          id name email
        }
      }
    `,
      data
    );

    revalidatePath("/users");
    return { success: true, data: result.insert_users_one };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
```

---

**Next**: Learn about [GraphQL and Hasura integration](./graphql-hasura.md) →
