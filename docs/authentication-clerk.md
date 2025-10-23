# Authentication with Clerk

Learn how to implement authentication in Analysis Hub using Clerk.

## Overview

Clerk provides complete user management with:

- Sign-up and sign-in flows
- Social logins (Google, GitHub, etc.)
- Multi-factor authentication
- User profiles and organizations
- Session management
- Role-based access control

## Why Clerk?

- **Zero backend code** - Fully managed authentication
- **Beautiful UI components** - Pre-built, customizable
- **Next.js optimized** - Built for the App Router
- **Real-time updates** - User state syncs automatically
- **Security first** - Industry-standard practices

## Initial Setup

### 1. Install Clerk

```bash
npm install @clerk/nextjs
```

### 2. Get Clerk Credentials

1. Sign up at [clerk.com](https://clerk.com)
2. Create a new application
3. Copy your API keys from the dashboard

### 3. Configure Environment Variables

Add to `.env.local`:

```env
# Clerk Configuration
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Clerk URLs
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/onboarding
```

### 4. Wrap App with ClerkProvider

Update your root layout:

```typescript
// app/layout.tsx
import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Analysis Hub",
  description: "Data analysis platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        >
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
```

### 5. Create Middleware

Create `middleware.ts` in the project root:

```typescript
// middleware.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/webhooks(.*)",
]);

export default clerkMiddleware((auth, request) => {
  if (!isPublicRoute(request)) {
    auth().protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
```

## Authentication Pages

### Sign In Page

```typescript
// app/sign-in/[[...sign-in]]/page.tsx
import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <SignIn />
    </div>
  );
}
```

### Sign Up Page

```typescript
// app/sign-up/[[...sign-up]]/page.tsx
import { SignUp } from '@clerk/nextjs';

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <SignUp />
    </div>
  );
}
```

### User Profile Page

```typescript
// app/profile/page.tsx
import { UserProfile } from '@clerk/nextjs';

export default function ProfilePage() {
  return (
    <div className="container mx-auto py-8">
      <UserProfile />
    </div>
  );
}
```

## Accessing User Data

### In Server Components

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

      <div className="mt-6">
        <h2 className="text-xl font-semibold mb-4">User Info</h2>
        <pre className="bg-gray-100 p-4 rounded">
          {JSON.stringify(user, null, 2)}
        </pre>
      </div>
    </div>
  );
}
```

### In Client Components

```typescript
// components/user-button.tsx
'use client'

import { useUser, UserButton } from '@clerk/nextjs';

export default function UserInfo() {
  const { isLoaded, isSignedIn, user } = useUser();

  if (!isLoaded) {
    return <div>Loading...</div>;
  }

  if (!isSignedIn) {
    return <div>Not signed in</div>;
  }

  return (
    <div className="flex items-center gap-4">
      <span>Hello, {user.firstName}</span>
      <UserButton afterSignOutUrl="/" />
    </div>
  );
}
```

### In Server Actions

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

  // Create post with userId as author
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

## Hasura Integration

### Setup Webhook

Clerk can sync users to your database via webhooks.

#### 1. Create Webhook Endpoint

```typescript
// app/api/webhooks/clerk/route.ts
import { Webhook } from "svix";
import { headers } from "next/headers";
import { WebhookEvent } from "@clerk/nextjs/server";

const webhookSecret = process.env.CLERK_WEBHOOK_SECRET!;

export async function POST(req: Request) {
  const headerPayload = headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response("Error: Missing svix headers", { status: 400 });
  }

  const payload = await req.json();
  const body = JSON.stringify(payload);

  const wh = new Webhook(webhookSecret);
  let evt: WebhookEvent;

  try {
    evt = wh.verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    console.error("Error verifying webhook:", err);
    return new Response("Error: Verification failed", { status: 400 });
  }

  const eventType = evt.type;

  if (eventType === "user.created") {
    const { id, email_addresses, first_name, last_name, image_url } = evt.data;

    // Create user in Hasura
    const mutation = `
      mutation CreateUser($clerkId: String!, $email: String!, $firstName: String, $lastName: String, $imageUrl: String) {
        insert_users_one(object: {
          clerk_user_id: $clerkId,
          email: $email,
          first_name: $firstName,
          last_name: $lastName,
          image_url: $imageUrl
        }) {
          id
        }
      }
    `;

    await fetch(process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-hasura-admin-secret": process.env.HASURA_ADMIN_SECRET!,
      },
      body: JSON.stringify({
        query: mutation,
        variables: {
          clerkId: id,
          email: email_addresses[0].email_address,
          firstName: first_name,
          lastName: last_name,
          imageUrl: image_url,
        },
      }),
    });
  }

  if (eventType === "user.updated") {
    const { id, email_addresses, first_name, last_name, image_url } = evt.data;

    // Update user in Hasura
    const mutation = `
      mutation UpdateUser($clerkId: String!, $email: String!, $firstName: String, $lastName: String, $imageUrl: String) {
        update_users(
          where: { clerk_user_id: { _eq: $clerkId } },
          _set: {
            email: $email,
            first_name: $firstName,
            last_name: $lastName,
            image_url: $imageUrl
          }
        ) {
          affected_rows
        }
      }
    `;

    await fetch(process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-hasura-admin-secret": process.env.HASURA_ADMIN_SECRET!,
      },
      body: JSON.stringify({
        query: mutation,
        variables: {
          clerkId: id,
          email: email_addresses[0]?.email_address,
          firstName: first_name,
          lastName: last_name,
          imageUrl: image_url,
        },
      }),
    });
  }

  if (eventType === "user.deleted") {
    const { id } = evt.data;

    // Delete or soft-delete user in Hasura
    const mutation = `
      mutation DeleteUser($clerkId: String!) {
        update_users(
          where: { clerk_user_id: { _eq: $clerkId } },
          _set: { deleted_at: "now()" }
        ) {
          affected_rows
        }
      }
    `;

    await fetch(process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-hasura-admin-secret": process.env.HASURA_ADMIN_SECRET!,
      },
      body: JSON.stringify({
        query: mutation,
        variables: { clerkId: id },
      }),
    });
  }

  return new Response("Webhook processed", { status: 200 });
}
```

#### 2. Configure Webhook in Clerk Dashboard

1. Go to Clerk Dashboard → Webhooks
2. Add endpoint: `https://your-domain.com/api/webhooks/clerk`
3. Subscribe to events: `user.created`, `user.updated`, `user.deleted`
4. Copy signing secret to `.env.local`:

```env
CLERK_WEBHOOK_SECRET=whsec_...
```

### Hasura Permissions with Clerk

Configure Hasura to use Clerk user IDs:

```typescript
// lib/hasura-client.ts
import { auth } from "@clerk/nextjs/server";

export async function hasuraQuery(query: string, variables?: any) {
  const { userId, getToken } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const token = await getToken({ template: "hasura" });

  const response = await fetch(process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "X-Hasura-Role": "user",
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

## Protected Routes

### Server Components

```typescript
// app/dashboard/page.tsx
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  // User is authenticated
  return <div>Dashboard Content</div>;
}
```

### Client Components

```typescript
// app/dashboard/client-component.tsx
'use client'

import { useAuth } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function ProtectedComponent() {
  const { isLoaded, userId } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && !userId) {
      router.push('/sign-in');
    }
  }, [isLoaded, userId, router]);

  if (!isLoaded || !userId) {
    return <div>Loading...</div>;
  }

  return <div>Protected Content</div>;
}
```

## Role-Based Access Control

### Setting User Roles

In Clerk Dashboard:

1. Go to Users
2. Select a user
3. Add metadata:

```json
{
  "publicMetadata": {
    "role": "admin"
  }
}
```

### Checking Roles in Code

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

  return <div>Admin Dashboard</div>;
}
```

### Role Helper

```typescript
// lib/auth-helpers.ts
import { currentUser } from "@clerk/nextjs/server";

export async function requireRole(allowedRoles: string[]) {
  const user = await currentUser();

  if (!user) {
    throw new Error("Not authenticated");
  }

  const userRole = user.publicMetadata?.role as string;

  if (!allowedRoles.includes(userRole)) {
    throw new Error("Insufficient permissions");
  }

  return user;
}
```

Usage:

```typescript
// app/admin/actions.ts
"use server";

import { requireRole } from "@/lib/auth-helpers";

export async function deleteUser(userId: string) {
  await requireRole(["admin", "moderator"]);

  // Proceed with deletion
}
```

## UI Components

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
          <Link href="/posts">Posts</Link>

          <SignedOut>
            <SignInButton mode="modal">
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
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

### Custom Sign In Button

```typescript
// components/custom-sign-in.tsx
'use client'

import { useSignIn } from '@clerk/nextjs';
import { useState } from 'react';

export default function CustomSignIn() {
  const { isLoaded, signIn, setActive } = useSignIn();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!isLoaded) return;

    try {
      const result = await signIn.create({
        identifier: email,
        password,
      });

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
      }
    } catch (err) {
      console.error('Error:', err);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        className="w-full px-4 py-2 border rounded"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        className="w-full px-4 py-2 border rounded"
      />
      <button type="submit" className="w-full py-2 bg-blue-600 text-white rounded">
        Sign In
      </button>
    </form>
  );
}
```

## Customization

### Theme Customization

```typescript
// app/layout.tsx
import { ClerkProvider } from '@clerk/nextjs';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      appearance={{
        elements: {
          formButtonPrimary: 'bg-blue-600 hover:bg-blue-700',
          card: 'shadow-lg',
        },
        layout: {
          socialButtonsPlacement: 'bottom',
          socialButtonsVariant: 'iconButton',
        },
      }}
    >
      <html lang="en">
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
```

## Best Practices

### ✅ Do's

1. **Use middleware for route protection**
2. **Sync users to your database via webhooks**
3. **Store user data in your database**
4. **Use publicMetadata for roles**
5. **Implement proper error handling**

### ❌ Don'ts

1. **Don't store sensitive data in metadata**
2. **Don't bypass authentication checks**
3. **Don't expose secret keys in client code**
4. **Don't skip webhook verification**

## Troubleshooting

### Common Issues

**Redirect loop:**

- Check middleware configuration
- Verify public routes are marked correctly

**Webhook not working:**

- Verify signing secret
- Check endpoint URL is accessible
- Review webhook logs in Clerk Dashboard

**User not syncing to database:**

- Check webhook endpoint logs
- Verify Hasura mutations
- Check database permissions

## Resources

- [Clerk Documentation](https://clerk.com/docs)
- [Next.js Integration](https://clerk.com/docs/quickstarts/nextjs)
- [Hasura Integration](https://clerk.com/docs/integrations/databases/hasura)

---

**Next**: Learn about [background jobs with Trigger.dev](./trigger-dev.md) →
