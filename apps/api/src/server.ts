import express from "express";
import { logger } from "@repo/logger";
import cors from "cors";

import * as trpcExpress from "@trpc/server/adapters/express";
import { generateOpenApiDocument, createOpenApiExpressMiddleware } from "trpc-to-openapi";
import { apiReference } from "@scalar/express-api-reference";

import { serverRouter, createContext } from "@repo/trpc/server";

import { env } from "./env";

export const app = express();
app.set("trust proxy", true);

const openApiDocument = generateOpenApiDocument(serverRouter, {
  title: "Streamyst OpenAPI",
  version: "1.0.0",
  baseUrl: env.BASE_URL.concat("/api"),
});

if (env.NODE_ENV !== "prod") {
  app.use(
    cors({
      origin: "*",
    }),
  );
}

app.use(express.json());

// Token-bucket rate limiter for public form submissions
interface TokenBucket {
  tokens: number;
  lastRefilled: number;
}
const ipBuckets = new Map<string, TokenBucket>();
const LIMIT_BURST = 5; // Max 5 requests burst
const REFILL_RATE = 5 / 60000; // 5 tokens per 60,000 ms (1 token every 12 seconds)

const rateLimiter = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const url = req.originalUrl || req.url;
  const isSubmitRoute = url.includes("responses.submit") || url.includes("responses/submit");
  
  if (!isSubmitRoute) {
    return next();
  }

  const rawIp = req.ip || req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
  const ip = Array.isArray(rawIp) ? rawIp[0] : (rawIp as string);
  
  const now = Date.now();
  let bucket = ipBuckets.get(ip);
  
  if (!bucket) {
    bucket = { tokens: LIMIT_BURST, lastRefilled: now };
  } else {
    const elapsed = now - bucket.lastRefilled;
    const refilledTokens = elapsed * REFILL_RATE;
    bucket.tokens = Math.min(LIMIT_BURST, bucket.tokens + refilledTokens);
    bucket.lastRefilled = now;
  }
  
  if (bucket.tokens < 1) {
    logger.warn(`Rate limit exceeded for IP: ${ip} on route: ${url}`);
    return res.status(429).json({
      error: {
        message: "Rate limit exceeded. Please try again later.",
        code: "TOO_MANY_REQUESTS",
      },
    });
  }
  
  bucket.tokens -= 1;
  ipBuckets.set(ip, bucket);
  next();
};

app.use(rateLimiter);

app.get("/", (req, res) => {
  return res.json({ message: "Streamyst is up and running..." });
});

app.get("/health", (req, res) => {
  return res.json({ message: "Streamyst server is healthy", healthy: true });
});

logger.debug(`openapi.json: ${env.BASE_URL}/openapi.json`);
app.get("/openapi.json", (req, res) => {
  return res.json(openApiDocument);
});

logger.debug(`docs: ${env.BASE_URL}/docs`);
app.use("/docs", apiReference({ url: "/openapi.json" }));

app.use(
  "/api",
  createOpenApiExpressMiddleware({
    router: serverRouter,
    createContext,
  }),
);

app.use(
  "/trpc",
  trpcExpress.createExpressMiddleware({
    router: serverRouter,
    createContext,
  }),
);

export default app;
