import Link from "next/link";
import type { ReactNode } from "react";
import { InstallExample } from "./InstallExample";
import { InstallationAccordion, type InstallationStep, type StorageOption } from "./InstallationControls";
import {
  backendFor,
  InstallContainerRuntime,
  InstallHostDisk,
  ProviderCompute,
  ProviderDisk,
  type Backend,
  type DeploymentMode,
  type Provider,
} from "./ProviderInfrastructure";
import {
  InstallProviderContainers,
  InstallProviderHelm,
  InstallProviderOperator,
  ProviderChecklist,
  ProviderObjectStore,
  ProviderVerify,
} from "./ProviderInstallRunbook";
import { InstallProxy, InstallSizing } from "./InstallationDetails";
import { ProviderNetworking, TraefikIngress } from "./ProviderNetworking";
import { InstallQuadlet, QuadletRequirements } from "./QuadletInstall";

type Method = "helm" | "operator" | "docker" | "podman" | "quadlet";

const installation = "/self-hosted/installation";
const helmResources = "manage-resources-with-helm";
const helmResourceAnchors = Object.fromEntries([
  "prerequisites",
  "enterprise-license-optional",
  "1-create-a-dataset",
  "2-create-api-keys",
  "provide-your-own-key-value",
  "3-import-a-dashboard",
  "4-create-an-alert-target",
  "5-create-an-alert",
  "6-apply-the-configuration",
  "what-happens-on-later-upgrades",
].map((anchor) => [anchor, helmResources]));
const allStorage = ["aws", "s3", "gcp", "azure", "railway"] satisfies Backend[];
const s3Storage = ["aws", "s3", "railway"] satisfies Backend[];

function KubernetesRequirements({ method }: { method: "helm" | "operator" }) {
  return (
    <>
      <ul>
        <li>Use a Kubernetes cluster with ready worker nodes and an available CSI StorageClass. Confirm your kubeconfig targets the cluster where you want the Enterprise installation.</li>
        <li>Install kubectl and Helm. Helm is also used to set up the example Ingress controller. The Operator path needs Git and either Go and Make for a management-host build or Docker and an approved registry for an in-cluster image.</li>
        <li>Allow the cluster to pull the Enterprise image and to reach the selected object storage endpoint. Use a fresh namespace and an empty bucket or container for a new cluster.</li>
      </ul>
      <InstallExample>{[
        "kubectl config current-context",
        "kubectl get nodes",
        "kubectl get storageclass",
        "helm version",
      ].join("\n")}</InstallExample>
      {method === "operator" && <p>Check <code>kubectl explain statefulset.spec.persistentVolumeClaimRetentionPolicy</code> to confirm support for the StatefulSet policy used by this Operator.</p>}
      <p>To provision a cloud cluster from scratch, use the dedicated guide for <Link href={installation + "/guides/aws/kubernetes-" + method}>AWS</Link>, <Link href={installation + "/guides/azure/kubernetes-" + method}>Azure</Link>, or <Link href={installation + "/guides/google-cloud/kubernetes-" + method}>Google Cloud</Link>.</p>
    </>
  );
}

function KubernetesDisk() {
  return (
    <>
      <p>Create the namespace and record the durable CSI StorageClass. Replace <code>replace-with-storage-class</code> in the installation manifest with that name.</p>
      <InstallExample>{[
        "kubectl create namespace parseable --dry-run=client -o yaml | kubectl apply -f -",
        "kubectl get storageclass",
      ].join("\n")}</InstallExample>
      <ul>
        <li>Use a separate persistent staging claim per ingestor. Select a storage class and availability-zone policy that let the same disk reattach after a Pod is rescheduled.</li>
        <li>Reserve disk for each querier's hot tier and for the Prism cache. The configured object store keeps committed telemetry separately from these volumes.</li>
        <li>Confirm each required PVC becomes <code>Bound</code> after deployment. Before changing disk sizes, check whether your StorageClass allows PVC expansion.</li>
      </ul>
      <InstallSizing mode="distributed" />
    </>
  );
}

function LinuxRequirements({ method }: { method: "docker" | "podman" | "quadlet" }) {
  if (method === "quadlet") return <QuadletRequirements />;
  return (
    <>
      <p>Prepare one Linux host with durable disk and access to Quay and your object store. Install the runtime on the host and keep ports 8000, 8010, and 8020 private. This guide separates Parseable roles on one host. For Kubernetes-based scaling, use the <Link href={installation + "/kubernetes"}>Kubernetes guides</Link>.</p>
      <InstallContainerRuntime method={method} compose />
    </>
  );
}

function LinuxNetworking({ method }: { method: "docker" | "podman" | "quadlet" }) {
  return (
    <>
      <p>Configure an HTTPS reverse proxy on the same Linux host. On Ubuntu, install NGINX with <code>sudo apt-get install nginx</code>. {method === "quadlet" ? "The Quadlet services publish to loopback." : "The Compose services publish to loopback."} Save the proxy example in a file included by the NGINX <code>http</code> block, such as <code>/etc/nginx/conf.d/parseable.conf</code>.</p>
      <InstallProxy mode="distributed" />
      <p>A separate load balancer needs private routes to the backends. Keep the role ports private and allow HTTPS from the clients that need to reach this deployment.</p>
    </>
  );
}

function ProductionChecks({ kubernetes }: { kubernetes: boolean }) {
  return (
    <ul>
      <li><strong>Disk.</strong> {kubernetes ? "Confirm that staging and cache PVCs are Bound." : "Confirm /srv/parseable is mounted and each ingestor has a writable staging directory."} Verify that committed telemetry reaches the selected object store.</li>
      <li><strong>Sizing.</strong> Confirm that CPU, memory, and staging capacity match your peak ingestion and query load.</li>
      <li><strong>TLS.</strong> Verify that each HTTPS hostname presents a trusted certificate and responds to its liveness check.</li>
      <li><strong>Load balancing.</strong> Test the console, ingestion, and query endpoints from a client network. Confirm their backends are private and healthy.</li>
      <li><strong>Parseable.</strong> Confirm Enterprise is activated, the roles use the same cluster secret, and the sample event appears in a query response.</li>
    </ul>
  );
}

const diskClass = "replace-with-storage-class";

function storageOptions(method: Method, provider?: Provider): Backend[] {
  if (!provider) return method === "operator" ? s3Storage : allStorage;

  const preferred = backendFor(provider, method === "quadlet" ? "podman" : method);
  if (provider === "railway") return [preferred];
  const alternatives = method === "operator" ? s3Storage : ["s3" as const];
  return [...new Set([preferred, ...alternatives])];
}

export function MethodInstallation({ method, provider, mode = "distributed", children }: {
  method: Method;
  provider?: Provider;
  mode?: DeploymentMode;
  children?: ReactNode;
}) {
  const kubernetes = method === "helm" || method === "operator";
  const runtime = method === "quadlet" ? "podman" : method;
  const id = (generic: string, numbered: string) => provider ? numbered : generic;

  const choices: StorageOption[] = storageOptions(method, provider).map((backend) => {
    const host = provider ?? (backend === "s3" ? "aws" : backend);
    const storageClass = provider ? undefined : diskClass;
    const deployment = method === "helm"
      ? <InstallProviderHelm provider={host} backend={backend} diskClass={storageClass} />
      : method === "operator"
        ? <InstallProviderOperator provider={host} backend={backend} diskClass={storageClass} />
        : method === "quadlet"
          ? <InstallQuadlet backend={backend} />
          : <InstallProviderContainers provider={backend} method={method} mode={mode} />;
    return {
      backend,
      deployment,
      configuration: <ProviderObjectStore provider={host} backend={backend} method={runtime} mode={mode} />,
    };
  });

  const steps: InstallationStep[] = [
    {
      kind: "content",
      id: id("prepare", kubernetes ? "1-prepare-kubernetes" : "1-prepare-the-linux-host"),
      title: kubernetes ? "Prepare Kubernetes" : "Prepare the Linux host",
      content: provider
        ? <ProviderCompute provider={provider} method={runtime} mode={mode} />
        : kubernetes ? <KubernetesRequirements method={method} /> : <LinuxRequirements method={method} />,
    },
    {
      kind: "content",
      id: id("disk-and-sizing", "2-configure-disk-and-size-the-deployment"),
      title: "Configure disk and sizing",
      content: provider
        ? <><ProviderDisk provider={provider} method={runtime} mode={mode} /><InstallSizing mode={mode} /></>
        : kubernetes ? <KubernetesDisk /> : <><InstallHostDisk /><InstallSizing mode={mode} /></>,
    },
    {
      kind: "storage",
      id: id("configure-storage", "3-create-object-storage-and-configure-credentials"),
      title: "Configure object storage",
    },
    {
      kind: "deployment",
      id: id("install-parseable", "4-install-parseable-enterprise"),
      title: "Install Parseable Enterprise",
    },
    {
      kind: "content",
      id: id("tls-and-load-balancing", "5-configure-tls-and-load-balancing"),
      title: "Configure TLS and load balancing",
      content: provider
        ? <ProviderNetworking provider={provider} method={runtime} mode={mode} />
        : kubernetes ? <TraefikIngress method={method} /> : <LinuxNetworking method={method} />,
    },
    {
      kind: "content",
      id: id("activate-and-verify", "6-activate-parseable-and-verify-ingestion"),
      title: "Activate and verify Parseable",
      content: <ProviderVerify method={runtime} mode={mode} />,
    },
    {
      kind: "content",
      id: "production-checklist",
      title: "Production checklist",
      content: provider
        ? <ProviderChecklist provider={provider} method={runtime} mode={mode} />
        : <ProductionChecks kubernetes={kubernetes} />,
    },
  ];

  if (method === "helm") {
    steps.push({
      kind: "content",
      id: helmResources,
      title: "Manage resources with Helm",
      content: children ?? (
        <p>After verifying your deployment, follow <Link href={`${installation}/kubernetes/helm#${helmResources}`}>Manage resources with Helm</Link> to provision datasets, API keys, dashboards, alert targets, and alerts.</p>
      ),
    });
  }

  return (
    <>
      {method === "operator" && (
        <p>The Enterprise Operator uses S3-compatible storage. For native Azure Blob Storage or Google Cloud Storage, use <Link href={installation + "/kubernetes/helm"}>Helm</Link>.</p>
      )}
      <InstallationAccordion steps={steps} options={choices} anchorSteps={children ? helmResourceAnchors : undefined} />
    </>
  );
}
