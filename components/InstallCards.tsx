import type { ReactNode } from "react";
import { ArrowDown, ArrowUpRight, HardDrive, Layers3, Terminal } from "lucide-react";
import Link from "next/link";

const base = "/self-hosted/installation";

const logos = {
  helm: "helm.svg",
  kubernetes: "kubernetes.svg",
  docker: "docker.svg",
  podman: "podman.svg",
  aws: "aws.svg",
  eks: "amazon-eks.svg",
  ecs: "amazon-ecs.svg",
  azure: "azure.svg",
  gcp: "googlecloud.svg",
  gcs: "googlecloudstorage.svg",
  railway: "railway.svg",
  terraform: "terraform.svg",
  linux: "linux.svg",
  windows: "windows.svg",
  minio: "minio.svg",
  digitalocean: "digitalocean.svg",
} as const;

type Logo = keyof typeof logos | "disk" | "cluster" | "terminal";
type Method = "kubernetes" | "docker" | "podman";
type Variant = "standalone" | "operator";

export function InstallCards({ children, columns = 2 }: { children: ReactNode; columns?: 2 | 3 }) {
  return (
    <div className="not-prose @container my-5">
      <div className={columns === 3 ? "grid gap-3 @sm:grid-cols-2 @xl:grid-cols-3" : "grid gap-3 @sm:grid-cols-2"}>{children}</div>
    </div>
  );
}

export function InstallCard({
  title,
  description,
  logo,
  href,
}: {
  title: string;
  description: string;
  logo: Logo;
  href: string;
}) {
  const inPage = href.startsWith("#");
  const Arrow = inPage ? ArrowDown : ArrowUpRight;
  const CardLink = inPage ? "a" : Link;
  const logoBackground = logo === "aws" || logo === "helm" ? "bg-white" : "bg-fd-background";

  return (
    <CardLink
      href={href}
      data-install-card
      className="group relative flex h-full min-w-0 flex-col gap-3 rounded-xl border border-fd-border bg-fd-card p-4 text-fd-card-foreground shadow-sm transition-colors hover:border-fd-primary/50 hover:bg-fd-accent/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary"
    >
      <div className="flex items-start justify-between gap-3">
        <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-lg border border-fd-border/75 ${logoBackground}`}>
          {logo === "disk" ? (
            <HardDrive className="size-5 text-fd-primary" />
          ) : logo === "cluster" ? (
            <Layers3 className="size-5 text-fd-primary" />
          ) : logo === "terminal" ? (
            <Terminal className="size-5 text-fd-primary" />
          ) : (
            <img
              src={`/docs/images/integrations/${logos[logo]}`}
              alt=""
              width={24}
              height={24}
              loading="lazy"
              className={`size-6 object-contain${logo === "railway" ? " dark:invert" : ""}`}
            />
          )}
        </span>
        <Arrow aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-fd-muted-foreground transition-colors group-hover:text-fd-primary" />
      </div>
      <div>
        <h3 className="text-sm font-semibold leading-5">{title}</h3>
        <p className="mt-1 text-sm leading-5 text-fd-muted-foreground">{description}</p>
      </div>
    </CardLink>
  );
}

const providers = {
  aws: { title: "AWS", path: `${base}/providers/aws`, storage: "Amazon S3" },
  azure: { title: "Azure", path: `${base}/providers/azure`, storage: "Azure Blob Storage" },
  gcp: { title: "Google Cloud", path: `${base}/providers/google-cloud`, storage: "Cloud Storage" },
  railway: { title: "Railway", path: `${base}/providers/railway`, storage: "Railway Buckets" },
} as const;

const platform = {
  kubernetes: { aws: "Amazon EKS", azure: "AKS", gcp: "GKE" },
  docker: { aws: "Docker on EC2", azure: "Docker on Azure VMs", gcp: "Docker on Compute Engine" },
  podman: { aws: "Podman on EC2", azure: "Podman on Azure VMs", gcp: "Podman on Compute Engine" },
};

export function CloudInstallCards({
  method,
  variant,
}: {
  method?: Method;
  variant?: Variant;
}) {
  const guide = method === "kubernetes"
    ? variant === "operator" ? "kubernetes-operator" : "kubernetes-helm"
    : `${method}-${variant === "standalone" ? "standalone" : "compose"}`;
  return (
    <InstallCards>
      {(["aws", "azure", "gcp", "railway"] as const).map((logo) => {
        const { title, path, storage } = providers[logo];
        const description = !method
          ? logo === "railway"
            ? "Deploy on Railway or connect an external deployment to Railway Buckets."
            : `Choose Kubernetes, Docker, or Podman with ${storage}.`
          : logo === "railway"
            ? "Use Railway Buckets from infrastructure you run outside Railway."
            : `${platform[method][logo]} with ${storage}.`;

        return (
          <InstallCard
            key={logo}
            logo={logo}
            title={title}
            href={method ? `${base}/guides/${logo === "gcp" ? "google-cloud" : logo}/${guide}` : path}
            description={description}
          />
        );
      })}
    </InstallCards>
  );
}

export function CloudMethodCards() {
  return (
    <InstallCards>
      <InstallCard logo="kubernetes" title="Kubernetes" href="#kubernetes" description="Deploy to a cluster with Helm or the Operator, depending on the storage backend." />
      <InstallCard logo="docker" title="Docker" href="#docker" description="Run Enterprise with Docker on a Linux host." />
      <InstallCard logo="podman" title="Podman" href="#podman" description="Run Enterprise with Podman on a Linux host." />
    </InstallCards>
  );
}

export const containerStorageAnchors = {
  aws: "amazon-s3-or-s3-compatible-storage",
  gcp: "google-cloud-storage",
  azure: "azure-blob-storage",
  railway: "railway-buckets",
} as const;

export function ContainerStorageCards({ local = false }: { local?: boolean }) {
  return (
    <InstallCards>
      {local && <InstallCard logo="disk" title="Local disk" href="#local-storage" description="Store data and staged writes on persistent disks for a single server." />}
      <InstallCard logo="aws" title="Amazon S3 or compatible storage" href={`#${containerStorageAnchors.aws}`} description="Use an S3 endpoint, bucket, and credentials." />
      <InstallCard logo="gcs" title="Google Cloud Storage" href={`#${containerStorageAnchors.gcp}`} description="Use a GCS bucket and a mounted service-account key." />
      <InstallCard logo="azure" title="Azure Blob Storage" href={`#${containerStorageAnchors.azure}`} description="Use a storage account, container, and access key." />
      <InstallCard logo="railway" title="Railway Buckets" href={`#${containerStorageAnchors.railway}`} description="Connect to a private bucket using its S3-compatible endpoint." />
    </InstallCards>
  );
}
