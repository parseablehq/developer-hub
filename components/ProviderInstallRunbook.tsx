import Link from "next/link";
import mdxComponents from "fumadocs-ui/mdx";
import { InstallExample } from "./InstallExample";
import {
  backendFor,
  config,
  providerInfo,
  storageClass,
  type Backend,
  type DeploymentMode,
  type Provider,
  type Runtime,
} from "./ProviderInfrastructure";
import {
  composeTemplate,
  enterpriseImage,
  helmTemplate,
  operatorDeployment,
  operatorRbac,
  operatorRevision,
  operatorTemplate,
} from "../lib/install-runbook-templates";

const base = "/self-hosted/installation";

function ObjectStoreSetup({ backend }: { backend: Backend }) {
  switch (backend) {
    case "aws":
      return (
        <>
          <p>Create a private bucket in the deployment region. This example uses <code>us-west-2</code>, which requires a location constraint. For <code>us-east-1</code>, omit the location constraint. Use a globally unique bucket name.</p>
          <InstallExample>{[
            "export AWS_REGION=us-west-2",
            "export BUCKET_NAME=replace-with-unique-bucket",
            "aws s3api create-bucket --bucket \"$BUCKET_NAME\" --region \"$AWS_REGION\" \\",
            "  --create-bucket-configuration LocationConstraint=\"$AWS_REGION\"",
            "aws s3api put-public-access-block --bucket \"$BUCKET_NAME\" \\",
            "  --public-access-block-configuration \\",
            "  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true",
          ].join("\n")}</InstallExample>
          <p>Create or select a Parseable IAM identity. Replace the bucket name in both resources below and attach the policy to that identity. Use an approved access key for the example or follow the <Link href={base + "/standalone/aws-eks"}>EKS service-account identity setup</Link> for IAM role authentication. For IAM, lifecycle, and encryption options, see <Link href="/self-hosted/installation/container-storage#amazon-s3-or-s3-compatible-storage">Amazon S3 configuration</Link>.</p>
          <InstallExample lang="json">{JSON.stringify({
            Version: "2012-10-17",
            Statement: [
              {
                Effect: "Allow",
                Action: ["s3:ListBucket", "s3:GetBucketLocation"],
                Resource: "arn:aws:s3:::replace-with-unique-bucket",
              },
              {
                Effect: "Allow",
                Action: ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
                Resource: "arn:aws:s3:::replace-with-unique-bucket/*",
              },
            ],
          }, null, 2)}</InstallExample>
        </>
      );
    case "azure":
      return (
        <>
          <p>In Azure CLI, sign in to your subscription. Use the resource group and region from AKS or the VM. Set a globally unique storage account name. The caller needs permission to create accounts and create blobs or containers in that account.</p>
          <InstallExample>{[
            "RESOURCE_GROUP=parseable-rg",
            "AZURE_LOCATION=eastus",
            "STORAGE_ACCOUNT=replacewithuniquename",
            "az storage account create --name \"$STORAGE_ACCOUNT\" --resource-group \"$RESOURCE_GROUP\" \\",
            "  --location \"$AZURE_LOCATION\" --sku Standard_LRS --kind StorageV2 \\",
            "  --allow-blob-public-access false --https-only true",
            "az storage container create --name parseable --account-name \"$STORAGE_ACCOUNT\" --auth-mode login",
          ].join("\n")}</InstallExample>
          <p>Copy an access key from the storage account into the configuration below. If your organization uses service principals, see the <Link href="/self-hosted/installation/container-storage#azure-service-principal-credentials">service-principal settings</Link>.</p>
        </>
      );
    case "gcp":
      return (
        <>
          <p>Use an empty bucket in the deployment region. Give a dedicated service account bucket-scoped object access, then save its key where the Parseable workloads can read it. Run the commands on an authorized workstation or on the deployment host, and preserve the private key permissions when moving the file.</p>
          <InstallExample>{[
            "export PROJECT_ID=your-google-cloud-project",
            "export REGION=us-central1",
            "export BUCKET_NAME=replace-with-unique-bucket",
            "umask 077",
            "mkdir -p credentials",
            "gcloud storage buckets create \"gs://$BUCKET_NAME\" --location \"$REGION\" \\",
            "  --project \"$PROJECT_ID\" --uniform-bucket-level-access",
            "gcloud iam service-accounts create parseable-store --project \"$PROJECT_ID\"",
            "STORE_ACCOUNT=\"parseable-store@$PROJECT_ID.iam.gserviceaccount.com\"",
            "gcloud storage buckets add-iam-policy-binding \"gs://$BUCKET_NAME\" \\",
            "  --member \"serviceAccount:$STORE_ACCOUNT\" --role roles/storage.objectAdmin",
            "gcloud iam service-accounts keys create credentials/key.json \\",
            "  --iam-account \"$STORE_ACCOUNT\" --project \"$PROJECT_ID\"",
          ].join("\n")}</InstallExample>
          <p>For other ways to provision credentials, see <Link href="/self-hosted/installation/container-storage#gcs-kubernetes-with-workload-identity">Workload Identity</Link> and <Link href="/self-hosted/installation/container-storage#gcs-iam-permissions">service-account permissions</Link>.</p>
        </>
      );
    case "railway":
      return (
        <ol>
          <li>In your Railway project, create a Storage Bucket dedicated to Parseable.</li>
          <li>In the bucket's Credentials tab, copy the base HTTPS endpoint, name, region, and read/write credentials. Use the base endpoint without the bucket prefix.</li>
          <li>Allow HTTPS connectivity from the runtime to the endpoint. The supplied configuration uses virtual-hosted addressing. See the <a href="https://docs.railway.com/storage-buckets">Railway Bucket settings</a>.</li>
        </ol>
      );
    case "s3":
      return (
        <ol>
          <li>In your S3-compatible service, such as MinIO, create an empty bucket for this cluster. For MinIO, use the bucket administration console to create the bucket.</li>
          <li>Issue a read/write access key scoped to that bucket. Record its S3 API endpoint, region, and bucket name. Use the API endpoint rather than the administration console URL.</li>
          <li>Confirm the cluster or host can reach the endpoint over HTTPS. For MinIO, use the default path-style addressing. If your provider requires virtual-hosted addressing, set <code>P_S3_PATH_STYLE=false</code> on each role.</li>
          <li>For provider-specific settings, see <Link href="/self-hosted/installation/container-storage#s3-s3-compatible-storage">MinIO and Cloudflare R2</Link> or <Link href="/self-hosted/installation/container-storage#digitalocean-spaces">DigitalOcean Spaces</Link>.</li>
        </ol>
      );
  }
}

export function ProviderObjectStore({ provider, method, mode, backend = backendFor(provider, method) }: {
  provider: Provider;
  method: Runtime;
  mode: DeploymentMode;
  backend?: Backend;
}) {
  const { name, command, kubernetes, container } = config[backend];
  const isKubernetes = method === "helm" || method === "operator";

  return (
    <>
      <ObjectStoreSetup backend={backend} />
      {isKubernetes ? (
        <>
          <p>Save these settings as <code>parseable.env</code> with a strong administrator password and the {name} values. {mode === "distributed" && <>Generate the shared cluster secret with <code>openssl rand -hex 32</code> and keep it stable across all roles.</>}</p>
          <InstallExample lang="dotenv">{[
            "username=replace-with-admin-username",
            "password=replace-with-strong-password",
            ...(mode === "distributed" ? ["cluster.secret=replace-with-shared-random-secret"] : []),
            ...kubernetes,
          ].join("\n")}</InstallExample>
          <InstallExample>{[
            "chmod 600 parseable.env",
            "kubectl -n parseable create secret generic parseable-env-secret \\",
            "  --from-env-file=parseable.env --dry-run=client -o yaml | kubectl apply -f -",
            ...(backend === "gcp" ? [
              "kubectl -n parseable create secret generic parseable-gcs-key \\",
              "  --from-file=key.json=credentials/key.json --dry-run=client -o yaml | kubectl apply -f -",
            ] : []),
          ].join("\n")}</InstallExample>
          <p>Store the credentials and cluster secret in your secret manager. Avoid checking the local file or any credential JSON into version control.</p>
        </>
      ) : (
        <>
          <p>In <code>/srv/parseable/deploy</code>, save the following as <code>parseable.env</code>. Replace the placeholders and restrict the file with <code>chmod 600 parseable.env</code>. {mode === "distributed" && <>Generate the cluster secret with <code>openssl rand -hex 32</code> and keep it stable across all roles. </>}This deployment uses <code>{command}</code> for {name}.</p>
          <InstallExample lang="dotenv">{[
            "P_ADDR=0.0.0.0:8000",
            "P_USERNAME=replace-with-admin-username",
            "P_PASSWORD=replace-with-strong-password",
            ...(mode === "distributed" ? ["P_CLUSTER_SECRET=replace-with-shared-random-secret"] : []),
            ...container,
          ].join("\n")}</InstallExample>
          {backend === "gcp" && (
            <p>Mount <code>credentials/key.json</code> read-only. After setting directory mode <code>0700</code> and file mode <code>0600</code>, run <code>{method === "docker" ? "sudo chown" : "podman unshare chown"} 10001:10001 credentials credentials/key.json</code> so the Enterprise process can traverse the directory and read the key.</p>
          )}
        </>
      )}
    </>
  );
}

export function providerHelmValues(
  provider: Provider,
  backend: Backend = backendFor(provider, "helm"),
  diskClass: string = storageClass[provider],
) {
  return helmTemplate
    .replace("type: s3-store", "type: " + config[backend].command)
    .replace("secretName: parseable-env-secret", "secretName: parseable-env-secret" + (backend === "gcp"
      ? "\n    gcsCredentials:\n      secretName: parseable-gcs-key\n      secretKey: key.json\n      mountPath: /var/secrets/google"
      : ""))
    .replaceAll("<storage-class>", diskClass)
    .replaceAll("RUST_LOG: warn", "RUST_LOG: warn" + (backend === "railway" ? "\n        P_S3_PATH_STYLE: \"false\"" : ""));
}

export function providerOperatorResource(
  provider: Provider,
  diskClass: string = storageClass[provider],
  backend: Backend = backendFor(provider, "operator"),
) {
  return operatorTemplate
    .replaceAll("replace-with-storage-class", diskClass)
    .replaceAll("      env:\n", "      env:\n" + (backend === "railway" ? "        - {name: P_S3_PATH_STYLE, value: \"false\"}\n" : ""));
}

export function providerCompose(provider: Backend, method: "docker" | "podman") {
  return composeTemplate
    .replace(/\$\{PARSEABLE_IMAGE[^}]+\}/, enterpriseImage)
    .replace(/\$\{PARSEABLE_STORE[^}]+\}/, config[provider].command)
    .replaceAll(":ro\n", method === "podman" ? ":ro,z\n" : ":ro\n")
    .replace(/:(\/data\/(?:staging|hot-tier))$/gm, method === "podman" ? ":$1:Z" : ":$1");
}

export function PodmanComposeExample() {
  return <InstallExample lang="yaml">{composeTemplate
    .replaceAll(":ro\n", ":ro,z\n")
    .replace(/:(\/data\/(?:staging|hot-tier))$/gm, ":$1:Z")}</InstallExample>;
}

export function InstallProviderHelm({ provider, backend, diskClass }: {
  provider: Provider;
  backend?: Backend;
  diskClass?: string;
}) {
  return (
    <>
      <ol>
        <li>Save these values as <code>parseable-values.yaml</code>. Confirm that the StorageClass exists and matches the disk plan from step 2. Replace the sample CPU, memory, replica, and PVC values before deploying a production workload.</li>
        <li>Use the release name <code>parseable</code> in the <code>parseable</code> namespace so the Service names match the HTTPS manifest.</li>
      </ol>
      <InstallExample lang="yaml">{providerHelmValues(provider, backend, diskClass)}</InstallExample>
      <p>Render the exact chart version, then apply it. Verify Prism, querier, and ingestor Pods become ready and claims bind.</p>
      <InstallExample>{[
        "helm repo add parseable https://charts.parseable.com",
        "helm repo update parseable",
        "helm template parseable parseable/parseable --version 3.2.10 \\",
        "  --namespace parseable -f parseable-values.yaml > parseable-rendered.yaml",
        "helm upgrade --install parseable parseable/parseable --version 3.2.10 \\",
        "  --namespace parseable -f parseable-values.yaml --wait --timeout 10m",
        "kubectl -n parseable get pods,pvc,svc",
      ].join("\n")}</InstallExample>
    </>
  );
}

export function InstallProviderOperator({ provider, diskClass, backend }: {
  provider: Provider;
  diskClass?: string;
  backend?: Backend;
}) {
  return (
    <>
      <p>Install the pinned controller's CRDs. Confirm that you are still targeting the intended cluster. Use the Go version in the repository's <code>go.mod</code> if you build the manager locally.</p>
      <InstallExample>{[
        "git clone https://github.com/parseablehq/parseable-operator.git",
        "cd parseable-operator",
        "git checkout " + operatorRevision,
        "kubectl apply -f config/crd/bases",
        "kubectl get crd parseableclusters.parseable.com",
      ].join("\n")}</InstallExample>
      <details>
        <summary>Run the controller from a management host for evaluation</summary>
        <p>Use an approved Kubernetes identity with access to reconcile the Parseable namespace. Keep the controller running in this terminal while applying the Parseable resource in a second terminal.</p>
        <InstallExample>{"make build\n./bin/manager"}</InstallExample>
      </details>
      <details>
        <summary>Run the controller in Kubernetes</summary>
        <p>Build the image and push it to the container registry your cluster can reach. Replace the registry path with your own.</p>
        <InstallExample>{[
          "OPERATOR_IMAGE=registry.example.com/parseable/operator:0716906",
          "docker build -t \"$OPERATOR_IMAGE\" .",
          "docker push \"$OPERATOR_IMAGE\"",
        ].join("\n")}</InstallExample>
        <p>Have a cluster administrator review these permissions. The manager's reads are cluster-wide, while the write role in this example is scoped to the <code>parseable</code> namespace.</p>
        <InstallExample lang="yaml">{operatorRbac}</InstallExample>
        <p>Save the following as <code>operator.yaml</code>, replace the image path, and run <code>kubectl apply -f operator.yaml</code>. Use <code>kubectl -n parseable-operator rollout status deployment/parseable-operator</code> to confirm the manager is ready.</p>
        <InstallExample lang="yaml">{operatorDeployment}</InstallExample>
      </details>
      <p>With the manager running, save the following as <code>parseable-cluster.yaml</code>. Replace any StorageClass placeholder and tune resources and volumes for this deployment. The init containers in the example set volume ownership for UID 10001. If your cluster blocks root init containers, use storage provisioned with the correct permissions before removing the init containers.</p>
      <InstallExample lang="yaml">{providerOperatorResource(provider, diskClass, backend)}</InstallExample>
      <InstallExample>{[
        "kubectl apply --dry-run=server -f parseable-cluster.yaml",
        "kubectl apply -f parseable-cluster.yaml",
        "kubectl -n parseable get parseableclusters,statefulsets,pods,pvc,svc",
      ].join("\n")}</InstallExample>
      <p>Use one <code>ParseableCluster</code> per namespace. Keep the headless Services for node addressing. The role Services in the HTTPS example handle client traffic.</p>
    </>
  );
}

export function InstallProviderContainers({
  provider,
  method,
  mode,
}: {
  provider: Backend;
  method: "docker" | "podman";
  mode: "standalone" | "distributed";
}) {
  const podman = method === "podman";
  if (mode === "standalone") {
    return (
      <>
        <p>On your mounted data disk, create a staging directory for the single server and give the Enterprise container permission to write. From <code>/srv/parseable/deploy</code>, keep the <code>parseable.env</code> file from step 3.</p>
        <InstallExample>{[
          "mkdir -p data/standalone/staging",
          (podman ? "podman unshare" : "sudo") + " chown 10001:10001 data/standalone/staging",
          method + " run -d --name parseable-enterprise --restart unless-stopped \\",
          "  --env-file ./parseable.env -e P_STAGING_DIR=/data/staging \\",
          "  -p 127.0.0.1:8000:8000 \\",
          "  -v \"$PWD/data/standalone/staging:/data/staging" + (podman ? ":Z" : "") + "\" \\",
          "  -v \"$PWD/credentials:/run/parseable-credentials:ro" + (podman ? ",z" : "") + "\" \\",
          "  " + enterpriseImage + " parseable-enterprise " + config[provider].command,
          method + " logs --tail 100 parseable-enterprise",
          "curl --fail-with-body http://127.0.0.1:8000/api/v1/liveness",
        ].join("\n")}</InstallExample>
      </>
    );
  }

  return (
    <>
      <p>Run these from <code>/srv/parseable/deploy</code>. Use per-role staging directories and a separate hot-tier directory. Save the Compose definition as <code>compose.yaml</code> beside the private environment file.</p>
      <InstallExample>{[
        "mkdir -p data/prism/staging data/query/staging data/query/hot-tier data/ingest/staging",
        (podman ? "podman unshare" : "sudo") + " chown 10001:10001 \\",
        "  data/prism/staging data/query/staging data/query/hot-tier data/ingest/staging",
      ].join("\n")}</InstallExample>
      {podman && <p>The volume suffixes in the example support SELinux. Use private <code>:Z</code> labels for staging and shared <code>:ro,z</code> for the credential directory. Remove the label suffixes if your platform does not use SELinux and rejects them. Use a Compose provider that supports health-based dependencies.</p>}
      <InstallExample lang="yaml">{providerCompose(provider, method)}</InstallExample>
      <InstallExample>{[
        method + " compose config --quiet",
        method + " compose pull",
        method + " compose up -d",
        method + " compose ps",
        method + " compose logs --tail 100",
      ].join("\n")}</InstallExample>
      <p>This stack separates the roles on one host. If you add a role replica, assign its own service name, private endpoint, port, and staging directory before adding it to the load balancer.</p>
    </>
  );
}

export function ProviderVerify({ method, mode }: { method: Runtime; mode: DeploymentMode }) {
  const kubernetes = method === "helm" || method === "operator";
  return (
    <>
      <ol>
        <li>Sign in to the console at <code>https://parseable.example.com</code> using the administrator credentials from step 3.</li>
        <li>For Enterprise version 3.2.9 or later, activate the default license with a valid business email before sending or querying data.</li>
        <li>{mode === "distributed" ? "Send the sample event to the ingestion hostname and query it from the query hostname." : "Use the standalone server's HTTPS hostname to ingest and query the sample event."}</li>
      </ol>
      <InstallExample>{[
        mode === "distributed" ? "INGEST_URL=https://ingest.example.com" : "INGEST_URL=https://parseable.example.com",
        mode === "distributed" ? "QUERY_URL=https://query.example.com" : "QUERY_URL=https://parseable.example.com",
        "PARSEABLE_USER=your-admin-username",
        "",
        "curl --fail-with-body --user \"$PARSEABLE_USER\" \\",
        "  --header 'X-P-Stream: install_smoke_test' \\",
        "  --header 'Content-Type: application/json' \\",
        "  --data '[{\"message\":\"hello from Parseable\"}]' \\",
        "  \"$INGEST_URL/api/v1/ingest\"",
        "",
        "curl --fail-with-body --user \"$PARSEABLE_USER\" \\",
        "  --header 'Content-Type: application/json' \\",
        "  --data '{\"query\":\"SELECT * FROM install_smoke_test LIMIT 10\",\"startTime\":\"10m\",\"endTime\":\"now\"}' \\",
        "  \"$QUERY_URL/api/v1/query\"",
      ].join("\n")}</InstallExample>
      <p>Confirm that the response includes the test message. If a request returns <code>license not activated</code>, activate in the console first. If the roles cannot connect to object storage, confirm the endpoint, credentials, bucket permissions, and shared cluster secret.</p>
      {kubernetes
        ? <p>If Pods are pending, inspect <code>kubectl -n parseable get events --sort-by=.lastTimestamp</code> and review each PVC. If HTTPS reports a bad gateway, verify that the Ingress controller can reach the role Services and their EndpointSlices.</p>
        : <p>If a container exits, inspect its logs and verify that <code>/srv/parseable</code> is mounted and the runtime can write to the staging directory. For a bad gateway, check the role's loopback port and your proxy upstream.</p>}
    </>
  );
}

export function ProviderChecklist({ provider, method, mode }: { provider: Provider; method: Runtime; mode: DeploymentMode }) {
  const { table: Table } = mdxComponents;
  const { disk } = providerInfo[provider];
  const isKubernetes = method === "helm" || method === "operator";
  const claims = isKubernetes ? "Check that every required staging and cache PVC is Bound." : "Check that /srv/parseable is mounted and the staging directories survive a container restart.";
  return (
    <Table>
      <thead><tr><th scope="col">Area</th><th scope="col">Ready for traffic when</th></tr></thead>
      <tbody>
        <tr><th scope="row"><Link href="#2-configure-disk-and-size-the-deployment">Disk and object storage</Link></th><td>Parseable can write to the selected object store. {isKubernetes ? "The chosen CSI StorageClass supplies persistent disks. " : "Container staging is on " + disk + ". "}{claims}</td></tr>
        <tr><th scope="row"><Link href="#2-configure-disk-and-size-the-deployment">Sizing</Link></th><td>Compute and PVC or mount capacity match the workload. Check peak ingest, buffering during an object-store interruption, and concurrent queries.</td></tr>
        <tr><th scope="row">TLS</th><td>Each published HTTPS hostname presents a trusted certificate and returns a successful liveness response.</td></tr>
        <tr><th scope="row">Load balancing</th><td>{mode === "distributed" ? "Console, ingestion, and query requests reach the expected roles." : "Console, ingestion, and query requests reach the standalone server."} Backends are private and healthy.</td></tr>
        <tr><th scope="row">Parseable</th><td>Enterprise is activated and the test event is visible through the query API. {mode === "distributed" && "Every role uses the same cluster secret."}</td></tr>
      </tbody>
    </Table>
  );
}
