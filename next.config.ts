import type { NextConfig } from "next";

// The browser only ever talks to this origin. `/api/*` is forwarded to the NestJS backend, so the
// httpOnly refresh cookie is first-party (no CORS, SameSite=Lax just works).
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3000";
// Read at build time, like the rewrite: rebuild after changing any of these.
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3000";
const STORAGE_URL = process.env.STORAGE_ORIGIN || "http://localhost:9000";
const development = process.env.NODE_ENV === "development";

const socket = new URL(SOCKET_URL);
const storage = new URL(STORAGE_URL).origin;

// Inline scripts stay allowed: a per-request nonce would rule out prerendering the pages.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${storage}`,
  `media-src 'self' blob: ${storage}`,
  "font-src 'self'",
  `connect-src 'self' ${socket.origin} ${socket.origin.replace(/^http/, "ws")} ${storage}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  /* config options here */
  // Only the Docker image wants the self-contained server; `pnpm start` does not work with it.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  poweredByHeader: false,
  experimental: {
    agentFeedback: true,
    // Next keeps only 10 MB of a request by default. A chat export with media is bigger; the
    // backend refuses anything over 40 MB.
    proxyClientMaxBodySize: "41mb",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/:path*` }];
  },
};

export default nextConfig;
