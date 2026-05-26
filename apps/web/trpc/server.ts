import type { ServerRouter } from "@repo/trpc/client";
import { createTRPCProxyClient, httpBatchLink, httpLink } from "@repo/trpc/client";
import { env } from "~/env.js";
import { cookies } from "next/headers";

export const api = createTRPCProxyClient<ServerRouter>({
  links: [
    httpBatchLink({
      url: env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:3001/trpc",
      async headers() {
        const cookieStore = await cookies();
        return {
          cookie: cookieStore.toString(),
        };
      },
    }),
  ],
});

export const apiStreaming = createTRPCProxyClient<ServerRouter>({
  links: [
    httpLink({
      url: env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:3001/trpc",
      async headers() {
        const cookieStore = await cookies();
        return {
          cookie: cookieStore.toString(),
        };
      },
    }),
  ],
});
