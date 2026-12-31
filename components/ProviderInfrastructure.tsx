import { InstallExample } from "./InstallExample";

export const providerInfo = {
  aws: { name: "AWS", cluster: "Amazon EKS", host: "Amazon EC2", disk: "Amazon EBS gp3", slug: "aws" },
  azure: { name: "Azure", cluster: "Azure Kubernetes Service", host: "an Azure Linux VM", disk: "Azure Managed Disk", slug: "azure" },
  gcp: { name: "Google Cloud", cluster: "Google Kubernetes Engine", host: "a Compute Engine VM", disk: "Compute Engine Persistent Disk", slug: "google-cloud" },
  railway: { name: "Railway", cluster: "your own Kubernetes cluster", host: "your own Linux host", disk: "a persistent disk on that host", slug: "railway" },
} as const;

export type Provider = keyof typeof providerInfo;
export type Runtime = "helm" | "operator" | "docker" | "podman";
export type DeploymentMode = "standalone" | "distributed";
export type Backend = Provider | "s3";

export const config = {
  aws: {
    command: "s3-store",
    name: "Amazon S3",
    kubernetes: [
      "s3.url=https://s3.us-west-2.amazonaws.com",
      "s3.region=us-west-2",
      "s3.bucket=replace-with-bucket-name",
      "s3.access.key=replace-with-access-key",
      "s3.secret.key=replace-with-secret-key",
    ],
    container: [
      "P_S3_URL=https://s3.us-west-2.amazonaws.com",
      "P_S3_REGION=us-west-2",
      "P_S3_BUCKET=replace-with-bucket-name",
      "P_S3_ACCESS_KEY=replace-with-access-key",
      "P_S3_SECRET_KEY=replace-with-secret-key",
    ],
  },
  azure: {
    command: "blob-store",
    name: "Azure Blob Storage",
    kubernetes: [
      "azr.url=https://replace-with-account.blob.core.windows.net",
      "azr.account=replace-with-account",
      "azr.container=parseable",
      "azr.access_key=replace-with-access-key",
    ],
    container: [
      "P_AZR_URL=https://replace-with-account.blob.core.windows.net",
      "P_AZR_ACCOUNT=replace-with-account",
      "P_AZR_CONTAINER=parseable",
      "P_AZR_ACCESS_KEY=replace-with-access-key",
    ],
  },
  gcp: {
    command: "gcs-store",
    name: "Google Cloud Storage",
    kubernetes: [
      "gcs.url=https://storage.googleapis.com",
      "gcs.bucket=replace-with-bucket-name",
    ],
    container: [
      "P_GCS_BUCKET=replace-with-bucket-name",
      "GOOGLE_APPLICATION_CREDENTIALS=/run/parseable-credentials/key.json",
    ],
  },
  railway: {
    command: "s3-store",
    name: "Railway Buckets",
    kubernetes: [
      "s3.url=https://replace-with-base-endpoint",
      "s3.region=replace-with-bucket-region",
      "s3.bucket=replace-with-bucket-name",
      "s3.access.key=replace-with-access-key",
      "s3.secret.key=replace-with-secret-key",
    ],
    container: [
      "P_S3_URL=https://replace-with-base-endpoint",
      "P_S3_REGION=replace-with-bucket-region",
      "P_S3_BUCKET=replace-with-bucket-name",
      "P_S3_ACCESS_KEY=replace-with-access-key",
      "P_S3_SECRET_KEY=replace-with-secret-key",
      "P_S3_PATH_STYLE=false",
    ],
  },
  s3: {
    command: "s3-store",
    name: "an external S3-compatible bucket",
    kubernetes: [
      "s3.url=https://replace-with-base-endpoint",
      "s3.region=replace-with-bucket-region",
      "s3.bucket=replace-with-bucket-name",
      "s3.access.key=replace-with-access-key",
      "s3.secret.key=replace-with-secret-key",
    ],
    container: [
      "P_S3_URL=https://replace-with-base-endpoint",
      "P_S3_REGION=replace-with-bucket-region",
      "P_S3_BUCKET=replace-with-bucket-name",
      "P_S3_ACCESS_KEY=replace-with-access-key",
      "P_S3_SECRET_KEY=replace-with-secret-key",
    ],
  },
} as const;

export function backendFor(provider: Provider, method: Runtime): Backend {
  return method === "operator" && (provider === "azure" || provider === "gcp")
    ? "s3"
    : provider;
}

const eksSetup = [
  "export AWS_REGION=us-west-2",
  "export CLUSTER_NAME=parseable-eks",
  "aws sts get-caller-identity",
  "eksctl create cluster --name \"$CLUSTER_NAME\" --region \"$AWS_REGION\" \\",
  "  --managed --nodes 3 --node-type m6i.xlarge \\",
  "  --node-private-networking --with-oidc",
  "aws eks update-kubeconfig --region \"$AWS_REGION\" --name \"$CLUSTER_NAME\"",
  "kubectl get nodes",
].join("\n");

const aksSetup = [
  "az login",
  "az account set --subscription YOUR_SUBSCRIPTION_ID",
  "export RESOURCE_GROUP=parseable-rg",
  "export AZURE_LOCATION=eastus",
  "export CLUSTER_NAME=parseable-aks",
  "az group create --name \"$RESOURCE_GROUP\" --location \"$AZURE_LOCATION\"",
  "az aks create --resource-group \"$RESOURCE_GROUP\" --name \"$CLUSTER_NAME\" \\",
  "  --enable-managed-identity --node-count 3 --node-vm-size Standard_D4s_v5 \\",
  "  --enable-disk-driver --generate-ssh-keys",
  "az aks get-credentials --resource-group \"$RESOURCE_GROUP\" --name \"$CLUSTER_NAME\"",
  "kubectl get nodes",
].join("\n");

const gkeSetup = [
  "export PROJECT_ID=your-google-cloud-project",
  "export REGION=us-central1",
  "export CLUSTER_NAME=parseable-gke",
  "gcloud services enable container.googleapis.com compute.googleapis.com storage.googleapis.com \\",
  "  --project \"$PROJECT_ID\"",
  "gcloud container clusters create \"$CLUSTER_NAME\" --region \"$REGION\" \\",
  "  --project \"$PROJECT_ID\" --num-nodes 1 --machine-type e2-standard-4 \\",
  "  --addons GcePersistentDiskCsiDriver --release-channel regular",
  "gcloud container clusters get-credentials \"$CLUSTER_NAME\" \\",
  "  --region \"$REGION\" --project \"$PROJECT_ID\"",
  "kubectl get nodes",
].join("\n");

const vmSteps = {
  aws: {
    console: "EC2 → Instances → Launch instances",
    network: "Select the VPC and subnet. Use a security group that allows SSH only from your management network. Allow TCP 443 from approved clients if a proxy will run on this VM.",
    disk: "Create an encrypted gp3 EBS volume in the VM's Availability Zone, then attach it under EC2 → Volumes. Keep it separate from the root volume.",
    url: "https://docs.aws.amazon.com/ebs/latest/userguide/ebs-using-volumes.html",
  },
  azure: {
    console: "Virtual machines → Create → Azure virtual machine",
    network: "Pick the resource group, region, subnet, and size. Use an SSH key and a network security group scoped to your management network and approved HTTPS clients.",
    disk: "On the VM's Disks tab, create and attach a managed data disk. Keep the OS disk and staging disk separate.",
    url: "https://learn.microsoft.com/azure/virtual-machines/linux/attach-disk-portal",
  },
  gcp: {
    console: "Compute Engine → VM instances → Create instance",
    network: "Select the project, VPC, subnet, and zone. Use OS Login or scoped SSH access. Allow HTTPS to the proxy from approved clients in your VPC firewall rules.",
    disk: "Create a zonal Persistent Disk in the instance's zone and attach it as an additional disk. Choose a disk type and size for your ingest workload.",
    url: "https://docs.cloud.google.com/compute/docs/disks/add-persistent-disk",
  },
  railway: {
    console: "your infrastructure provider's VM or server console",
    network: "Use an external Linux server with SSH and outbound HTTPS access to the Railway Bucket endpoint. Run the reverse proxy on that host or on a private peer.",
    disk: "Attach a durable data disk from the host provider. Railway Buckets store committed data while this disk holds pending writes and caches.",
    url: "https://docs.railway.com/storage-buckets",
  },
};

export function InstallContainerRuntime({ method, compose }: { method: "docker" | "podman"; compose: boolean }) {
  return (
    method === "docker"
    ? <>
        <p>On Ubuntu, add Docker's signed repository and install Docker Engine{compose ? " with Compose v2" : ""}. If already installed, check the version and continue. See the <a href="https://docs.docker.com/engine/install/ubuntu/">supported Ubuntu releases</a>.</p>
        <InstallExample>{[
          "sudo apt-get update",
          "sudo apt-get install ca-certificates curl",
          "sudo install -m 0755 -d /etc/apt/keyrings",
          "sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc",
          "sudo chmod a+r /etc/apt/keyrings/docker.asc",
          "sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<EOF",
          "Types: deb",
          "URIs: https://download.docker.com/linux/ubuntu",
          "Suites: $(. /etc/os-release && echo \"$VERSION_CODENAME\")",
          "Components: stable",
          "Architectures: $(dpkg --print-architecture)",
          "Signed-By: /etc/apt/keyrings/docker.asc",
          "EOF",
          "sudo apt-get update",
          "sudo apt-get install docker-ce docker-ce-cli containerd.io" + (compose ? " docker-compose-plugin" : ""),
          "sudo docker version",
          ...(compose ? ["sudo docker compose version"] : []),
        ].join("\n")}</InstallExample>
        <p>Run the Docker commands below with an account authorized to use Docker. If your host requires sudo, use it for each Docker command.</p>
      </>
    : <>
        <p>Install Podman{compose ? " and an external Compose provider" : ""}. Run the deployment commands as the regular user who will own the rootless containers.</p>
        <InstallExample>{[
          "sudo apt-get update",
          "sudo apt-get install podman uidmap" + (compose ? " podman-compose" : ""),
          "podman info",
          ...(compose ? ["podman compose version"] : []),
        ].join("\n")}</InstallExample>
        <p>If rootless initialization fails, make sure the user has Linux subordinate UID and GID mappings. See the <a href="https://docs.podman.io/en/stable/markdown/podman.1.html#rootless-mode">Podman rootless requirements</a>.</p>
      </>
  );
}

export function ProviderCompute({ provider, method, mode }: { provider: Provider; method: Runtime; mode: DeploymentMode }) {
  if (method === "docker" || method === "podman") {
    const { console, network } = vmSteps[provider];
    return (
      <>
        <ol>
          <li>Open {console} and provision a host with Ubuntu 24.04 LTS or use an existing Linux server. Size the host for the Parseable roles you will run.</li>
          <li>{network} Keep ports 8000, 8010, and 8020 private.</li>
          <li>Connect to the VM before running the Linux commands in this guide.</li>
        </ol>
        <InstallContainerRuntime method={method} compose={mode === "distributed"} />
      </>
    );
  }

  if (provider === "railway") {
    return (
      <>
        <p>Railway supplies the bucket in this path. Use a Kubernetes cluster that you operate outside Railway with an available CSI StorageClass and access to the bucket's HTTPS endpoint.</p>
        <InstallExample>{"kubectl config current-context\nkubectl get nodes\nkubectl get storageclass"}</InstallExample>
        <p>Confirm that the nodes are ready and your context points to the cluster where you want to install Enterprise.</p>
      </>
    );
  }

  const steps = {
    aws: {
      before: "Install the AWS CLI, eksctl, and kubectl, then authenticate to the AWS account you intend to use. The example creates three managed EC2 workers in private subnets. For an existing cluster, skip creation and update kubeconfig.",
      snippet: eksSetup,
      docs: "https://docs.aws.amazon.com/eks/latest/eksctl/creating-and-managing-clusters.html",
    },
    azure: {
      before: "Use Azure CLI and kubectl with an account that can create AKS resources. The commands create an evaluation cluster with three Linux nodes. For an existing AKS cluster, fetch its credentials and check node readiness.",
      snippet: aksSetup,
      docs: "https://learn.microsoft.com/azure/aks/learn/quick-kubernetes-deploy-cli",
    },
    gcp: {
      before: "Install the Google Cloud CLI, kubectl, and gke-gcloud-auth-plugin. Use a billing-enabled project. The example creates a regional GKE Standard cluster with one worker per node location. For an existing cluster, fetch its credentials and check node readiness.",
      snippet: gkeSetup,
      docs: "https://docs.cloud.google.com/kubernetes-engine/docs/deploy-app-cluster",
    },
  }[provider];
  return (
    <>
      <p>{steps.before}</p>
      <InstallExample>{steps.snippet}</InstallExample>
      <p>Wait for the workers to report <code>Ready</code>. The example worker sizes are for validation. Use the sizing checkpoint below to choose production capacity. See the <a href={steps.docs}>provider's cluster setup guide</a> for network and access options.</p>
    </>
  );
}

export function InstallHostDisk({ provider }: { provider?: Provider }) {
  const context = provider ? vmSteps[provider] : undefined;
  return (
    <>
      <p>{context ? <>{context.disk} See the <a href={context.url}>provider's storage instructions</a> for attachment details.</> : "Attach a durable disk to the Linux host. Use it for ingestor staging, query hot tier, and Prism staging. Keep it separate from the boot disk."}</p>
      <ol>
        <li>Use <code>lsblk -f</code> to identify the attached data disk. If it is a new blank volume, create a filesystem with <code>sudo mkfs.ext4 /dev/REPLACE_WITH_EMPTY_DATA_DISK</code>. Preserve any existing filesystem.</li>
        <li>Mount it at <code>/srv/parseable</code>. Replace <code>/dev/REPLACE_WITH_DATA_DISK</code> with the verified device or partition that contains the filesystem.</li>
      </ol>
      <InstallExample>{[
        "sudo lsblk -f",
        "sudo mkdir -p /srv/parseable",
        "sudo mount /dev/REPLACE_WITH_DATA_DISK /srv/parseable",
        "sudo blkid /dev/REPLACE_WITH_DATA_DISK",
        "mountpoint /srv/parseable",
      ].join("\n")}</InstallExample>
      <p>Add the filesystem UUID to <code>/etc/fstab</code> so the mount survives reboot. For this ext4 example, use <code>UUID=REPLACE_WITH_UUID /srv/parseable ext4 defaults 0 2</code>. Test with <code>sudo mount -a</code> and <code>findmnt /srv/parseable</code>.</p>
      <p>Create your working directory on the mounted disk. Keep the environment file and key readable only by the deployment user or the container identity that needs them.</p>
      <InstallExample>{[
        "mountpoint -q /srv/parseable && \\",
        "  sudo install -d -m 0750 -o \"$(id -u)\" -g \"$(id -g)\" /srv/parseable/deploy",
        "cd /srv/parseable/deploy",
        "umask 077",
        "mkdir -p credentials",
      ].join("\n")}</InstallExample>
    </>
  );
}

const ebsClass = [
  "apiVersion: storage.k8s.io/v1",
  "kind: StorageClass",
  "metadata:",
  "  name: parseable-gp3",
  "provisioner: ebs.csi.aws.com",
  "parameters:",
  "  type: gp3",
  "  encrypted: \"true\"",
  "allowVolumeExpansion: true",
  "volumeBindingMode: WaitForFirstConsumer",
  "reclaimPolicy: Retain",
].join("\n");

export const storageClass = { aws: "parseable-gp3", azure: "managed-csi-premium", gcp: "premium-rwo", railway: "replace-with-storage-class" } as const;

export function ProviderDisk({ provider, method, mode }: { provider: Provider; method: Runtime; mode: DeploymentMode }) {
  if (method === "docker" || method === "podman") return <InstallHostDisk provider={provider} />;

  return (
    <>
      {provider === "aws" && <>
        <p>For the EKS managed EC2 node group above, install the EBS CSI add-on and authorize its service account if the add-on is missing. Existing installations can reuse an encrypted gp3 class. This example uses the standard CSI driver. EKS Auto Mode uses its own provisioner and StorageClass.</p>
        <InstallExample>{[
          "aws eks describe-addon --cluster-name \"$CLUSTER_NAME\" \\",
          "  --addon-name aws-ebs-csi-driver --region \"$AWS_REGION\"",
          "# If the standard EBS CSI add-on is missing, create its role and add it:",
          "eksctl utils associate-iam-oidc-provider --cluster \"$CLUSTER_NAME\" --region \"$AWS_REGION\" --approve",
          "eksctl create iamserviceaccount --cluster \"$CLUSTER_NAME\" --region \"$AWS_REGION\" \\",
          "  --namespace kube-system --name ebs-csi-controller-sa \\",
          "  --role-name parseable-ebs-csi --role-only --approve \\",
          "  --attach-policy-arn arn:aws:iam::aws:policy/AmazonEBSCSIDriverPolicyV2",
          "EBS_ROLE_ARN=$(aws iam get-role --role-name parseable-ebs-csi --query 'Role.Arn' --output text)",
          "aws eks create-addon --cluster-name \"$CLUSTER_NAME\" --region \"$AWS_REGION\" \\",
          "  --addon-name aws-ebs-csi-driver --service-account-role-arn \"$EBS_ROLE_ARN\"",
          "aws eks wait addon-active --cluster-name \"$CLUSTER_NAME\" \\",
          "  --addon-name aws-ebs-csi-driver --region \"$AWS_REGION\"",
        ].join("\n")}</InstallExample>
        <p>Save this as <code>parseable-storage-class.yaml</code> and apply it with <code>kubectl apply -f parseable-storage-class.yaml</code>. Check the <a href="https://docs.aws.amazon.com/eks/latest/userguide/ebs-csi.html">EBS CSI instructions</a> if your cluster uses a different IAM model.</p>
        <InstallExample lang="yaml">{ebsClass}</InstallExample>
      </>}
      {provider === "azure" && <p>Use AKS’s Azure Disk CSI driver and select <code>managed-csi-premium</code> or an available durable Azure Disk class. Check that the nodes support the disk SKU. If the driver is missing, enable it with <code>az aks update --resource-group "$RESOURCE_GROUP" --name "$CLUSTER_NAME" --enable-disk-driver</code>. See <a href="https://learn.microsoft.com/azure/aks/concepts-storage">AKS storage options</a>.</p>}
      {provider === "gcp" && <p>Use the Persistent Disk CSI driver. Select <code>premium-rwo</code> if it is present, or an available CSI StorageClass that meets your disk requirements. If the driver is missing on a GKE Standard cluster, enable the <code>GcePersistentDiskCsiDriver</code> add-on. See the <a href="https://docs.cloud.google.com/kubernetes-engine/docs/how-to/persistent-volumes/gce-pd-csi-driver">GKE disk setup</a>.</p>}
      {provider === "railway" && <p>Use a durable CSI StorageClass on the external cluster. Select one that lets an ingestor reclaim its own volume after rescheduling. The Railway Bucket is the object store.</p>}
      <InstallExample>{"kubectl get storageclass\nkubectl create namespace parseable --dry-run=client -o yaml | kubectl apply -f -"}</InstallExample>
      {mode === "standalone"
        ? <p>Record the StorageClass name and use it for the standalone staging claim. Committed data goes to object storage. Give the worker enough CPU and memory for both ingest and query work.</p>
        : <p>Record the StorageClass name. Use a separate claim per ingestor for staging, a separate hot-tier claim for each querier, and a cache claim for Prism. Give the worker node pools enough CPU and memory for the desired replicas before applying the Enterprise configuration.</p>}
    </>
  );
}
