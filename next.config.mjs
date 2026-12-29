import { createMDX } from "fumadocs-mdx/next";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

const withMDX = createMDX();

const keyConceptRedirects = {
  "": "/key-concepts",
  "/index": "/key-concepts",
  "/data-model": "/key-concepts/data-model",
  "/ingestion": "/ingestion-reference",
  "/partitioning": "/key-concepts/partitioning",
  "/query": "/key-concepts/query",
  "/storage": "/key-concepts/storage",
  "/high-availability": "/key-concepts/high-availability",
  "/distributed-architecture": "/key-concepts/high-availability",
};

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  trailingSlash: false,
  basePath: "/docs",
  turbopack: {
    root: __dirname,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  async redirects() {
    return [
      { source: "/key-concepts/index", destination: "/key-concepts", permanent: true },
      ...["/overview/key-concepts", "/concepts"].flatMap((prefix) =>
        Object.entries(keyConceptRedirects).map(([suffix, destination]) => ({
          source: prefix + suffix,
          destination,
          permanent: true,
        })),
      ),
      { source: "/quickstart", destination: "/get-started", permanent: true },
      { source: "/quickstart/docker", destination: "/get-started#docker", permanent: true },
      { source: "/docker-quick-start", destination: "/get-started#docker", permanent: true },
      { source: "/server/get-started/docker-quick-start", destination: "/get-started#docker", permanent: true },
      { source: "/get-started/docker-quick-start", destination: "/get-started#docker", permanent: true },
      { source: "/quickstart/binary", destination: "/get-started#curl", permanent: true },
      { source: "/quickstart/cloud", destination: "/editions/cloud", permanent: true },
      { source: "/enterprise", destination: "/editions/compare", permanent: true },
    ];
  },
  async rewrites() {
    return [
      // Rewrite *.mdx requests to llms.mdx route for AI agents
      {
        source: "/:path*.mdx",
        destination: "/llms.mdx/:path*",
      },
    ];
  },
  async headers() {
    return [
      {
        // matching all API routes
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Credentials", value: "true" },
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET,OPTIONS,PATCH,DELETE,POST,PUT",
          },
          {
            key: "Access-Control-Allow-Headers",
            value:
              "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version",
          },
        ],
      },
    ];
  },
};

export default withMDX(config);
