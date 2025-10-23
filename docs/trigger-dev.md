# Background Jobs with Trigger.dev

Learn how to implement background jobs and scheduled tasks in Analysis Hub using Trigger.dev.

## Overview

Trigger.dev provides reliable background job execution with:

- Long-running tasks (hours, not seconds)
- Scheduled jobs (cron)
- Event-driven workflows
- Retry logic and error handling
- Job monitoring and logs
- Webhooks and integrations

## Why Trigger.dev?

- **Built for Next.js** - First-class App Router support
- **No infrastructure** - Fully managed
- **Development first** - Local testing built-in
- **Observable** - Real-time job monitoring
- **Type-safe** - Full TypeScript support
- **Reliable** - Automatic retries and error handling

## Initial Setup

### 1. Install Trigger.dev

```bash
npm install @trigger.dev/sdk@latest
npx trigger.dev@latest init
```

Follow the prompts:

- Select your framework: **Next.js (App Router)**
- Create account or login
- Choose project name

### 2. Environment Variables

Add to `.env.local`:

```env
# Trigger.dev Configuration
TRIGGER_SECRET_KEY=tr_dev_...

# Public key for client-side
NEXT_PUBLIC_TRIGGER_PUBLIC_KEY=pk_dev_...

# API URL (usually default)
TRIGGER_API_URL=https://api.trigger.dev
```

### 3. Project Structure

Trigger.dev creates this structure:

```
src/
  trigger/
    index.ts          # Trigger.dev initialization
    example.ts        # Example job (can delete)
```

### 4. Start Development Server

Terminal 1 - Next.js:

```bash
npm run dev
```

Terminal 2 - Trigger.dev:

```bash
npx trigger.dev@latest dev
```

The Trigger.dev CLI watches for job changes and syncs them to the platform.

## Creating Jobs

### Basic Job

```typescript
// src/trigger/jobs/hello-world.ts
import { eventTrigger } from "@trigger.dev/sdk";
import { client } from "../index";

client.defineJob({
  id: "hello-world",
  name: "Hello World",
  version: "0.0.1",
  trigger: eventTrigger({
    name: "hello.world",
  }),
  run: async (payload, io, ctx) => {
    await io.logger.info("Hello from Trigger.dev!", { payload });

    return {
      message: "Hello World!",
      timestamp: new Date().toISOString(),
    };
  },
});
```

### Data Processing Job

```typescript
// src/trigger/jobs/process-upload.ts
import { eventTrigger } from "@trigger.dev/sdk";
import { client } from "../index";
import { z } from "zod";

client.defineJob({
  id: "process-upload",
  name: "Process File Upload",
  version: "0.0.1",
  trigger: eventTrigger({
    name: "file.uploaded",
    schema: z.object({
      fileId: z.string(),
      fileName: z.string(),
      userId: z.string(),
    }),
  }),
  run: async (payload, io, ctx) => {
    // Log start
    await io.logger.info("Starting file processing", { payload });

    // Fetch file details from database
    const file = await io.runTask("fetch-file", async () => {
      const query = `
        query GetFile($id: uuid!) {
          files_by_pk(id: $id) {
            id
            url
            name
            user_id
          }
        }
      `;

      const response = await fetch(
        process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-hasura-admin-secret": process.env.HASURA_ADMIN_SECRET!,
          },
          body: JSON.stringify({
            query,
            variables: { id: payload.fileId },
          }),
        }
      );

      const result = await response.json();
      return result.data.files_by_pk;
    });

    // Process file (example: parse CSV)
    const processed = await io.runTask("process-data", async () => {
      // Your processing logic here
      await new Promise((resolve) => setTimeout(resolve, 2000)); // Simulate work

      return {
        rows: 1000,
        columns: 10,
        size: "2.5MB",
      };
    });

    // Update database with results
    await io.runTask("update-status", async () => {
      const mutation = `
        mutation UpdateFile($id: uuid!, $status: String!, $metadata: jsonb!) {
          update_files_by_pk(
            pk_columns: { id: $id },
            _set: { 
              status: $status,
              processed_at: "now()",
              metadata: $metadata
            }
          ) {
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
            id: payload.fileId,
            status: "completed",
            metadata: processed,
          },
        }),
      });
    });

    await io.logger.info("File processing complete", { processed });

    return {
      success: true,
      fileId: payload.fileId,
      result: processed,
    };
  },
});
```

### Scheduled Job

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
  run: async (payload, io, ctx) => {
    await io.logger.info("Generating daily report");

    // Fetch analytics data
    const stats = await io.runTask("fetch-stats", async () => {
      const query = `
        query GetDailyStats {
          users_aggregate {
            aggregate {
              count
            }
          }
          posts_aggregate(where: { created_at: { _gte: "now() - interval '24 hours'" } }) {
            aggregate {
              count
            }
          }
        }
      `;

      const response = await fetch(
        process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-hasura-admin-secret": process.env.HASURA_ADMIN_SECRET!,
          },
          body: JSON.stringify({ query }),
        }
      );

      const result = await response.json();
      return {
        totalUsers: result.data.users_aggregate.aggregate.count,
        postsLast24h: result.data.posts_aggregate.aggregate.count,
      };
    });

    // Send report (example: email, Slack, etc.)
    await io.runTask("send-report", async () => {
      // Your notification logic here
      await io.logger.info("Report sent", { stats });
    });

    return { success: true, stats };
  },
});
```

## Triggering Jobs

### From Server Actions

```typescript
// app/uploads/actions.ts
"use server";

import { client } from "@/trigger/index";
import { auth } from "@clerk/nextjs/server";

export async function uploadFile(formData: FormData) {
  const { userId } = await auth();

  if (!userId) {
    return { error: "Unauthorized" };
  }

  const file = formData.get("file") as File;

  // 1. Upload file (to S3, etc.)
  const fileId = await saveFile(file);

  // 2. Trigger background job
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

### From API Routes

```typescript
// app/api/process/route.ts
import { client } from "@/trigger/index";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { dataId } = await req.json();

  // Trigger job
  const event = await client.sendEvent({
    name: "data.process",
    payload: { dataId },
  });

  return NextResponse.json({
    success: true,
    eventId: event.id,
  });
}
```

### Programmatically

```typescript
import { client } from "@/trigger/index";

// Send event
await client.sendEvent({
  name: "user.welcome",
  payload: {
    userId: "user_123",
    email: "user@example.com",
  },
});
```

## Job Patterns

### Sequential Tasks

```typescript
client.defineJob({
  id: "sequential-workflow",
  name: "Sequential Workflow",
  version: "0.0.1",
  trigger: eventTrigger({ name: "workflow.start" }),
  run: async (payload, io) => {
    // Step 1
    const step1 = await io.runTask("step-1", async () => {
      // Task 1 logic
      return { data: "step1" };
    });

    // Step 2 (uses step1 result)
    const step2 = await io.runTask("step-2", async () => {
      // Task 2 logic using step1.data
      return { data: "step2" };
    });

    // Step 3
    const step3 = await io.runTask("step-3", async () => {
      // Task 3 logic
      return { data: "step3" };
    });

    return { step1, step2, step3 };
  },
});
```

### Parallel Tasks

```typescript
client.defineJob({
  id: "parallel-workflow",
  name: "Parallel Workflow",
  version: "0.0.1",
  trigger: eventTrigger({ name: "workflow.parallel" }),
  run: async (payload, io) => {
    // Run tasks in parallel
    const [result1, result2, result3] = await Promise.all([
      io.runTask("task-1", async () => {
        // Independent task 1
        return { data: "task1" };
      }),
      io.runTask("task-2", async () => {
        // Independent task 2
        return { data: "task2" };
      }),
      io.runTask("task-3", async () => {
        // Independent task 3
        return { data: "task3" };
      }),
    ]);

    return { result1, result2, result3 };
  },
});
```

### Error Handling

```typescript
client.defineJob({
  id: "error-handling",
  name: "Error Handling Example",
  version: "0.0.1",
  trigger: eventTrigger({ name: "task.risky" }),
  run: async (payload, io) => {
    try {
      const result = await io.runTask("risky-task", async () => {
        // This might fail
        if (Math.random() > 0.5) {
          throw new Error("Random failure");
        }
        return { success: true };
      });

      return result;
    } catch (error) {
      await io.logger.error("Task failed", { error });

      // Trigger fallback job
      await client.sendEvent({
        name: "task.failed",
        payload: {
          originalPayload: payload,
          error: error.message,
        },
      });

      throw error; // Re-throw for automatic retry
    }
  },
});
```

### Retry Configuration

```typescript
client.defineJob({
  id: "job-with-retries",
  name: "Job with Custom Retries",
  version: "0.0.1",
  trigger: eventTrigger({ name: "task.retry" }),
  // Custom retry configuration
  retry: {
    maxAttempts: 5,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 30000,
    factor: 2,
  },
  run: async (payload, io) => {
    // Job logic that will retry on failure
    const result = await io.runTask("api-call", async () => {
      // This will retry up to 5 times with exponential backoff
      const response = await fetch("https://api.example.com/data");
      return response.json();
    });

    return result;
  },
});
```

## Real-World Examples

### Email Notifications

```typescript
// src/trigger/jobs/send-email.ts
import { eventTrigger } from "@trigger.dev/sdk";
import { client } from "../index";
import { z } from "zod";

client.defineJob({
  id: "send-email",
  name: "Send Email",
  version: "0.0.1",
  trigger: eventTrigger({
    name: "email.send",
    schema: z.object({
      to: z.string().email(),
      subject: z.string(),
      template: z.string(),
      data: z.record(z.any()),
    }),
  }),
  run: async (payload, io) => {
    await io.logger.info("Sending email", { to: payload.to });

    // Send via your email provider (SendGrid, Resend, etc.)
    await io.runTask("send-email", async () => {
      // Email sending logic
      console.log("Email sent to:", payload.to);
    });

    return { success: true };
  },
});
```

### Data Export

```typescript
// src/trigger/jobs/export-data.ts
import { eventTrigger } from "@trigger.dev/sdk";
import { client } from "../index";

client.defineJob({
  id: "export-data",
  name: "Export User Data",
  version: "0.0.1",
  trigger: eventTrigger({ name: "export.request" }),
  run: async (payload, io) => {
    const { userId } = payload;

    // Fetch all user data
    const userData = await io.runTask("fetch-data", async () => {
      const query = `
        query GetUserData($userId: String!) {
          users(where: { clerk_user_id: { _eq: $userId } }) {
            id
            email
            posts { id title content }
            comments { id content }
          }
        }
      `;

      const response = await fetch(
        process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL!,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-hasura-admin-secret": process.env.HASURA_ADMIN_SECRET!,
          },
          body: JSON.stringify({ query, variables: { userId } }),
        }
      );

      return response.json();
    });

    // Generate export file
    const exportUrl = await io.runTask("generate-export", async () => {
      // Convert to CSV/JSON and upload to S3
      return "https://s3.example.com/exports/user-123.zip";
    });

    // Send download link
    await client.sendEvent({
      name: "email.send",
      payload: {
        to: userData.email,
        subject: "Your data export is ready",
        template: "data-export",
        data: { downloadUrl: exportUrl },
      },
    });

    return { success: true, exportUrl };
  },
});
```

### Webhook Processing

```typescript
// src/trigger/jobs/process-webhook.ts
import { eventTrigger } from "@trigger.dev/sdk";
import { client } from "../index";

client.defineJob({
  id: "process-webhook",
  name: "Process External Webhook",
  version: "0.0.1",
  trigger: eventTrigger({ name: "webhook.received" }),
  run: async (payload, io) => {
    await io.logger.info("Processing webhook", { payload });

    // Validate webhook signature
    await io.runTask("validate", async () => {
      // Validation logic
    });

    // Process webhook data
    const result = await io.runTask("process", async () => {
      // Transform and save data
      const mutation = `
        mutation InsertWebhookData($data: jsonb!) {
          insert_webhook_events_one(object: { data: $data }) {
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
          variables: { data: payload },
        }),
      });
    });

    return { success: true };
  },
});
```

## Testing Jobs

### Local Testing

```typescript
// Run this in your Next.js app to test jobs
// app/api/test-job/route.ts
import { client } from "@/trigger/index";
import { NextResponse } from "next/server";

export async function GET() {
  // Trigger job in development
  const event = await client.sendEvent({
    name: "hello.world",
    payload: { test: true },
  });

  return NextResponse.json({
    message: "Job triggered",
    eventId: event.id,
  });
}
```

Visit `http://localhost:3000/api/test-job` to trigger the job.

### Viewing Job Runs

1. Visit [Trigger.dev Dashboard](https://cloud.trigger.dev)
2. Navigate to your project
3. View "Runs" to see job execution logs
4. Click on a run to see detailed logs and timing

## Deployment

### Deploying to Production

1. **Set production environment variables** in Vercel:

   ```env
   TRIGGER_SECRET_KEY=tr_prod_...
   NEXT_PUBLIC_TRIGGER_PUBLIC_KEY=pk_prod_...
   ```

2. **Deploy to Vercel**:

   ```bash
   git push origin main
   ```

3. **Jobs automatically sync** when deployed

### Monitoring

- View job runs in Trigger.dev Dashboard
- Set up alerts for failed jobs
- Monitor job duration and success rates

## Best Practices

### ✅ Do's

1. **Use io.runTask for each logical step**
2. **Add descriptive logging with io.logger**
3. **Handle errors gracefully**
4. **Use schema validation for payloads**
5. **Keep jobs idempotent**
6. **Set appropriate retry configurations**

### ❌ Don'ts

1. **Don't put long-running logic in Server Actions**
2. **Don't skip error handling**
3. **Don't make jobs dependent on external state**
4. **Don't forget to test jobs locally**

## Common Use Cases

- 📊 **Data Processing**: Parse CSVs, process images, generate reports
- 📧 **Email Campaigns**: Send bulk emails, drip campaigns
- 🔄 **Data Sync**: Sync with external APIs, backup data
- 📅 **Scheduled Tasks**: Daily reports, cleanups, reminders
- 🪝 **Webhook Processing**: Handle external webhooks reliably
- 📦 **Batch Operations**: Bulk updates, exports, imports
- 🔔 **Notifications**: Digest emails, push notifications
- 🧹 **Maintenance**: Delete old data, optimize databases

## Troubleshooting

### Job not triggering

- Check event name matches exactly
- Verify TRIGGER_SECRET_KEY is set
- Check Trigger.dev CLI is running (`npx trigger.dev@latest dev`)

### Job failing

- Check logs in Trigger.dev Dashboard
- Verify environment variables are set
- Check database permissions
- Review retry configuration

## Resources

- [Trigger.dev Documentation](https://trigger.dev/docs)
- [Next.js Integration](https://trigger.dev/docs/documentation/frameworks/nextjs)
- [Job Examples](https://trigger.dev/docs/examples)

---

**Related**: [Server Actions](./server-actions.md) for synchronous operations →
