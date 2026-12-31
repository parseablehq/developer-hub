import { createMDX } from "fumadocs-mdx/next";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

const withMDX = createMDX({
  macro: {},
});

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
    const installation = "/self-hosted/installation";
    const objectStorage = installation + "/container-storage";
    const storageRedirects = {
      "/self-hosted/storage-targets": objectStorage,
      "/self-hosted/storage-targets/aws-s3": objectStorage + "#amazon-s3-or-s3-compatible-storage",
      "/self-hosted/storage-targets/gcp-storage": objectStorage + "#google-cloud-storage",
      "/self-hosted/storage-targets/azure-blob-storage": objectStorage + "#azure-blob-storage",
      "/self-hosted/storage-targets/digitalocean-spaces": objectStorage + "#digitalocean-spaces",
      "/storage/aws-s3": objectStorage + "#amazon-s3-or-s3-compatible-storage",
      "/storage/azure": objectStorage + "#azure-blob-storage",
      "/storage/azure-blob-storage": objectStorage + "#azure-blob-storage",
      "/storage": objectStorage,
    };

    return [
      ...Object.entries(storageRedirects).map(([source, destination]) => ({ source, destination, permanent: true })),
      ...[installation + "/standalone/kubernetes", "/installation/standalone/k8s", "/installation/standalone/setup-parseable-on-kubernetes"].map((source) => ({
        source, destination: installation + "/kubernetes/helm", permanent: true,
      })),
      ...["aws", "azure", "google-cloud", "railway"].map((provider) => ({
        source: `${installation}/guides/${provider}/kubernetes-helm-standalone`,
        destination: `${installation}/guides/${provider}/kubernetes-helm`,
        permanent: true,
      })),
      { source: "/self-hosted/observability-as-code", destination: "/self-hosted/installation/kubernetes/helm#manage-resources-with-helm", permanent: true },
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
      { source: "/user-guide/dashboard-templates", destination: "/user-guide/dashboards#dashboard-templates", permanent: true },
      { source: "/user-guide/github-connector", destination: "/ingest-data/github-connector", permanent: true },
      { source: "/enterprise", destination: "/editions/compare", permanent: true },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/index.mdx",
        destination: "/llms.mdx/index",
      },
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
