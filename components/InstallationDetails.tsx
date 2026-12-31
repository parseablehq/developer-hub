import Link from "next/link";
import mdxComponents from "fumadocs-ui/mdx";
import { containerStorageAnchors } from "./InstallCards";
import { InstallExample } from "./InstallExample";

const { h3: Heading, table: Table } = mdxComponents;

const install = "/self-hosted/installation";
const liveness = "/api/v1/liveness";
const sizing = [
  ["Prism", "16", "32 GiB"],
  ["Querier", "16", "32 GiB"],
  ["Ingestor", "8", "16 GiB"],
  ["Index, when deployed", "16", "32 GiB"],
];

type Mode = "distributed" | "standalone" | "both";

export function InstallSizing({ mode }: { mode: Mode }) {
  return (
    <>
      {mode !== "distributed" && (
        <p>Use one server for a standalone deployment. Size CPU and memory for ingest and query traffic on that server. Keep staged writes on persistent disk. If you use local storage, reserve a separate persistent data directory for the full retention period.</p>
      )}
      {mode !== "standalone" && (
        <>
          <p>Use the <Link href="/key-concepts/high-availability#high-availability">documented per-node recommendations</Link> as a starting point for production. For high availability, use multiple ingestors and give each replica its own staging volume.</p>
          <Table>
            <thead><tr><th scope="col">Role</th><th scope="col">vCPU</th><th scope="col">Memory</th></tr></thead>
            <tbody>
              {sizing.map(([role, cpu, memory]) => (
                <tr key={role}><th scope="row">{role}</th><td>{cpu}</td><td>{memory}</td></tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
      <ol>
        <li>Size staging for peak writes and the longest object-store interruption you need to absorb. Multiply peak staged bytes per second by the interruption window, then leave headroom.</li>
        <li>Estimate primary storage from measured daily committed data and your retention period. Leave room for metadata and growth.</li>
        {mode !== "standalone" && <li>Reserve separate disk for the querier hot tier and query spill if enabled. Validate CPU and memory under representative writes and concurrent queries.</li>}
      </ol>
    </>
  );
}

const hosts = ["parseable.example.com", "ingest.example.com", "query.example.com"];

export const ingressBackends = {
  helm: { services: ["parseable-prism-service", "parseable-ingestor-service", "parseable-querier-service"], port: 80 },
  operator: { services: ["parseable-prism", "parseable-ingestor", "parseable-query"], port: 8000 },
};

export function InstallIngress({
  method,
  ingressClass = "nginx",
}: {
  method: keyof typeof ingressBackends;
  ingressClass?: "nginx" | "traefik";
}) {
  const { services, port } = ingressBackends[method];
  const manifest = [
    "apiVersion: networking.k8s.io/v1",
    "kind: Ingress",
    "metadata:",
    "  name: parseable",
    "  namespace: parseable",
    ...(ingressClass === "traefik" ? [
      "  annotations:",
      "    traefik.ingress.kubernetes.io/router.entrypoints: websecure",
      "    traefik.ingress.kubernetes.io/router.tls: \"true\"",
    ] : []),
    "spec:",
    `  ingressClassName: ${ingressClass}`,
    "  tls:",
    "    - secretName: parseable-tls",
    "      hosts:",
    ...services.map((_, index) => `        - ${hosts[index]}`),
    "  rules:",
    ...services.flatMap((service, index) => [
      `    - host: ${hosts[index]}`,
      "      http:",
      "        paths:",
      "          - path: /",
      "            pathType: Prefix",
      "            backend:",
      "              service:",
      `                name: ${service}`,
      `                port: {number: ${port}}`,
    ]),
  ].join("\n");

  return (
    <>
      <ol>
        <li>Install an Ingress controller and find its IngressClass and load balancer address. Reserve the HTTPS hostnames you will use and obtain a trusted certificate covering them.</li>
        <li>Create a TLS Secret in the Parseable namespace. If a certificate controller manages this Secret, use its Secret name in the manifest.</li>
      </ol>
      <InstallExample>{[
        "kubectl -n parseable create secret tls parseable-tls",
        "  --cert=fullchain.pem --key=privkey.pem",
      ].join(" \\\n")}</InstallExample>
      <p>Save this as <code>parseable-ingress.yaml</code>. Replace the IngressClass, namespace, and hostnames as needed. Each ClusterIP Service sends traffic to ready Pods for its role. Keep the headless Services and node-to-node ports private.</p>
      <InstallExample lang="yaml">{manifest}</InstallExample>
      <p>Apply the Ingress, point DNS at the controller address, and test each HTTPS hostname. Set timeouts and request limits on the controller to match your workload.</p>
      <InstallExample>{[
        "kubectl apply -f parseable-ingress.yaml",
        "kubectl -n parseable get ingress,endpointslices",
        `curl --fail-with-body https://parseable.example.com${liveness}`,
      ].join("\n")}</InstallExample>
    </>
  );
}

export function InstallProxy({ mode }: { mode: Mode }) {
  const targets = [
    [mode === "standalone" ? "parseable" : "parseable_prism", "parseable.example.com", 8000],
    ...(mode === "standalone" ? [] : [
      ["parseable_ingest", "ingest.example.com", 8020],
      ["parseable_query", "query.example.com", 8010],
    ]),
  ] as const;
  const example = targets.map(([upstream, hostname, port]) => [
    `upstream ${upstream} {`,
    `    server 127.0.0.1:${port};`,
    "}",
    "",
    "server {",
    "    listen 443 ssl;",
    `    server_name ${hostname};`,
    "    ssl_certificate /etc/nginx/tls/fullchain.pem;",
    "    ssl_certificate_key /etc/nginx/tls/privkey.pem;",
    "",
    "    location / {",
    `        proxy_pass http://${upstream};`,
    "        proxy_http_version 1.1;",
    "        proxy_set_header Host $host;",
    "        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;",
    "        proxy_set_header X-Forwarded-Proto $scheme;",
    "    }",
    "}",
  ].join("\n")).join("\n\n");

  return (
    <>
      <ol>
        <li>Point DNS at the proxy or load balancer. Obtain a trusted certificate for each exposed hostname and configure its HTTPS listener on port 443.</li>
        <li>Keep application and node-to-node ports private. Proxy to loopback on the same host or use restricted private backend addresses from a separate proxy host.</li>
        <li>For NGINX, place the example in a file included by the <code>http</code> block. Replace the DNS name and certificate paths.</li>
      </ol>
      <InstallExample lang="nginx">{example}</InstallExample>
      {mode !== "distributed" && <p>For standalone, send console, ingest, and query traffic to the same backend on port 8000.</p>}
      {mode !== "standalone" && (
        <p>For distributed mode, each hostname in the example points to its own role. Add each replica to its role's upstream with its own address or port.</p>
      )}
      <p>Run <code>sudo nginx -t</code> and <code>sudo nginx -s reload</code>. Check <code>{liveness}</code> over HTTPS on each hostname. With a managed load balancer, use that path for health checks and set its request and timeout limits to match your workload.</p>
    </>
  );
}

const stores = {
  aws: {
    variables: [
      "P_S3_URL=https://s3.us-east-1.amazonaws.com",
      "P_S3_REGION=us-east-1",
      "P_S3_BUCKET=replace-with-bucket",
      "P_S3_ACCESS_KEY=replace-with-access-key",
      "P_S3_SECRET_KEY=replace-with-secret-key",
    ],
    command: "s3-store",
    setup: <p>Create a dedicated <Link href="/self-hosted/installation/container-storage#amazon-s3-or-s3-compatible-storage">S3 bucket</Link> and grant the Parseable identity read and write access. For MinIO or another S3-compatible store, use that service's API endpoint, region, and credentials.</p>,
  },
  gcp: {
    variables: ["P_GCS_BUCKET=replace-with-bucket", "GOOGLE_APPLICATION_CREDENTIALS=/run/parseable-credentials/key.json"],
    command: "gcs-store",
    setup: <p>Create a <Link href="/self-hosted/installation/container-storage#google-cloud-storage">Cloud Storage bucket and service account</Link>. Save the key as <code>credentials/key.json</code>. Mount the credentials directory read-only and allow the container's UID 10001 to read the file.</p>,
  },
  azure: {
    variables: [
      "P_AZR_URL=https://replace-with-account.blob.core.windows.net",
      "P_AZR_ACCOUNT=replace-with-account",
      "P_AZR_CONTAINER=replace-with-container",
      "P_AZR_ACCESS_KEY=replace-with-access-key",
    ],
    command: "blob-store",
    setup: <p>Create an <Link href="/self-hosted/installation/container-storage#azure-blob-storage">Azure storage account and container</Link>. Use its account key, or use the service-principal settings in the storage guide.</p>,
  },
  railway: {
    variables: [
      "P_S3_URL=https://replace-with-railway-bucket-endpoint",
      "P_S3_REGION=replace-with-bucket-region",
      "P_S3_BUCKET=replace-with-bucket",
      "P_S3_ACCESS_KEY=replace-with-access-key",
      "P_S3_SECRET_KEY=replace-with-secret-key",
      "P_S3_PATH_STYLE=false",
    ],
    command: "s3-store",
    setup: <p>Copy the S3 endpoint, bucket name, region, and read/write credentials from the Railway Bucket's Credentials tab. The endpoint should be the base HTTPS URL. Railway uses virtual-hosted addressing. See <Link href={`${install}/providers/railway#external-deployments`}>Railway Bucket access from your own infrastructure</Link>.</p>,
  },
};

export function InstallObjectStore({
  backend,
  nextHref,
  nextLabel,
}: {
  backend: keyof typeof stores;
  nextHref: string;
  nextLabel: string;
}) {
  const { command, variables, setup } = stores[backend];
  return (
    <>
      {setup}
      <p>Add these settings to <code>parseable.env</code>. Set the Enterprise storage command to <code>{command}</code>.</p>
      <InstallExample lang="dotenv">{variables.join("\n")}</InstallExample>
      <p><Link href={nextHref}>{nextLabel}</Link>.</p>
    </>
  );
}

const storeSections = [
  ["aws", "Amazon S3 or S3-compatible storage"],
  ["gcp", "Google Cloud Storage"],
  ["azure", "Azure Blob Storage"],
  ["railway", "Railway Buckets"],
] as const;

export function InstallObjectStores({
  nextHref,
  nextLabel,
}: {
  nextHref: string;
  nextLabel: string;
}) {
  return storeSections.map(([backend, title]) => (
    <section key={backend}>
      <Heading id={containerStorageAnchors[backend]}>{title}</Heading>
      <InstallObjectStore backend={backend} nextHref={nextHref} nextLabel={nextLabel} />
    </section>
  ));
}
