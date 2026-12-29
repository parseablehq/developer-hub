import { InstallExample } from "./InstallExample";
import { providerInfo, type DeploymentMode, type Provider, type Runtime } from "./ProviderInfrastructure";
import { ingressBackends, InstallIngress, InstallProxy } from "./InstallationDetails";

export function awsAlbManifest(method: keyof typeof ingressBackends) {
  const { services, port } = ingressBackends[method];
  const hosts = ["parseable.example.com", "ingest.example.com", "query.example.com"];
  const rules = services.flatMap((service, index) => [
    "    - host: " + hosts[index],
    "      http:",
    "        paths:",
    "          - path: /",
    "            pathType: Prefix",
    "            backend:",
    "              service:",
    "                name: " + service,
    "                port: {number: " + port + "}",
  ]);
  return [
    "apiVersion: networking.k8s.io/v1",
    "kind: Ingress",
    "metadata:",
    "  name: parseable",
    "  namespace: parseable",
    "  annotations:",
    "    alb.ingress.kubernetes.io/scheme: internal",
    "    alb.ingress.kubernetes.io/target-type: ip",
    "    alb.ingress.kubernetes.io/listen-ports: '[{\"HTTPS\":443}]'",
    "    alb.ingress.kubernetes.io/certificate-arn: arn:aws:acm:us-west-2:123456789012:certificate/REPLACE_WITH_CERTIFICATE_ID",
    "    alb.ingress.kubernetes.io/healthcheck-path: /api/v1/liveness",
    "spec:",
    "  ingressClassName: alb",
    "  rules:",
    ...rules,
  ].join("\n");
}

function AwsAlb({ method }: { method: keyof typeof ingressBackends }) {
  return (
    <>
      <p>Use the AWS Load Balancer Controller to create an internal Application Load Balancer for Parseable. The ALB terminates HTTPS with an ACM certificate and sends HTTP to the private Pod IP targets. Ensure the cluster's VPC has eligible private subnets in at least two Availability Zones and the subnets are discoverable by the controller.</p>
      <ol>
        <li>Check <code>kubectl -n kube-system get deployment aws-load-balancer-controller</code>. If the controller is already installed and ready, use it and continue to the certificate step.</li>
        <li>For a new controller, download and review the IAM policy for the chart release. Create the service account and install the controller using the EKS cluster variables from step 1.</li>
      </ol>
      <InstallExample>{[
        "curl --fail --location --output aws-lbc-policy.json \\",
        "  https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/v3.6.3/docs/install/iam_policy.json",
        "LBC_POLICY_ARN=$(aws iam create-policy --policy-name ParseableAWSLoadBalancerController \\",
        "  --policy-document file://aws-lbc-policy.json --query 'Policy.Arn' --output text)",
        "eksctl create iamserviceaccount --cluster \"$CLUSTER_NAME\" --region \"$AWS_REGION\" \\",
        "  --namespace kube-system --name aws-load-balancer-controller \\",
        "  --attach-policy-arn \"$LBC_POLICY_ARN\" --approve",
        "VPC_ID=$(aws eks describe-cluster --name \"$CLUSTER_NAME\" --region \"$AWS_REGION\" \\",
        "  --query 'cluster.resourcesVpcConfig.vpcId' --output text)",
        "helm repo add eks https://aws.github.io/eks-charts",
        "helm repo update eks",
        "helm install aws-load-balancer-controller eks/aws-load-balancer-controller \\",
        "  --namespace kube-system --version 3.6.3 --set clusterName=\"$CLUSTER_NAME\" \\",
        "  --set region=\"$AWS_REGION\" --set vpcId=\"$VPC_ID\" \\",
        "  --set serviceAccount.create=false --set serviceAccount.name=aws-load-balancer-controller",
        "kubectl -n kube-system rollout status deployment/aws-load-balancer-controller",
        "kubectl get ingressclass alb",
      ].join("\n")}</InstallExample>
      <p>If your account already has the controller IAM policy, use its ARN. See the <a href="https://docs.aws.amazon.com/eks/latest/userguide/lbc-helm.html">AWS controller installation guide</a> for upgrades and permissions.</p>
      <p>In AWS Certificate Manager, request or import a certificate in the ALB region. Include <code>parseable.example.com</code>, <code>ingest.example.com</code>, and <code>query.example.com</code>, or use your own hostnames. Complete DNS validation and wait for the certificate to be issued. Put its ARN and matching hostnames into this manifest.</p>
      <InstallExample lang="yaml">{awsAlbManifest(method)}</InstallExample>
      <p>Save the manifest as <code>parseable-ingress.yaml</code>, apply it, and wait for its address. In Route 53 or your DNS provider, create DNS records for the configured hostnames pointing to the ALB. Resolve and test those names from a network that can reach the internal ALB. The ALB health-check path is <code>/api/v1/liveness</code>.</p>
      <InstallExample>{[
        "kubectl apply -f parseable-ingress.yaml",
        "kubectl -n parseable get ingress parseable",
        "kubectl -n parseable get svc,endpointslices",
        "curl --fail-with-body https://parseable.example.com/api/v1/liveness",
      ].join("\n")}</InstallExample>
    </>
  );
}

export function TraefikIngress({
  provider,
  method,
}: {
  provider?: Exclude<Provider, "aws">;
  method: keyof typeof ingressBackends;
}) {
  const backend = provider ? {
    azure: "the Azure load balancer address on the controller Service",
    gcp: "the address that Google Cloud assigns to the controller Service",
    railway: "the load balancer or routed address from the external cluster",
  }[provider] : "the load balancer address assigned to the controller Service";

  return (
    <>
      <p>If the cluster already has an Ingress controller, use its IngressClass. Otherwise the example installs Traefik with a Kubernetes <code>LoadBalancer</code> Service. Confirm the cluster can provision that Service before applying the Ingress. For a private service, configure the cloud's internal load-balancer settings first.</p>
      <InstallExample>{[
        "helm repo add traefik https://traefik.github.io/charts",
        "helm repo update traefik",
        "helm upgrade --install traefik traefik/traefik --namespace ingress-system \\",
        "  --create-namespace --set ingressClass.isDefaultClass=false \\",
        "  --set ingressClass.name=traefik --set providers.kubernetesIngress.enabled=true --wait",
        "kubectl -n ingress-system get svc traefik",
        "kubectl get ingressclass",
      ].join("\n")}</InstallExample>
      <p>Point the HTTPS hostnames at {backend}. If you use an existing controller, set its class in the manifest and use its HTTPS routing annotations. See the <a href="https://doc.traefik.io/traefik/reference/install-configuration/providers/kubernetes/kubernetes-ingress/">Traefik Ingress provider documentation</a> for the Traefik example.</p>
      <InstallIngress method={method} ingressClass="traefik" />
    </>
  );
}

export function ProviderNetworking({
  provider,
  method,
  mode,
}: {
  provider: Provider;
  method: Runtime;
  mode: DeploymentMode;
}) {
  if (method === "helm" || method === "operator") {
    return provider === "aws"
      ? <AwsAlb method={method} />
      : <TraefikIngress provider={provider} method={method} />;
  }

  return (
    <>
      <p>Install NGINX on {providerInfo[provider].host} with <code>sudo apt-get install nginx</code>. Provision a trusted certificate and key for the public or private DNS names you will use. Copy the proxy configuration into a file included by the NGINX <code>http</code> block, such as <code>/etc/nginx/conf.d/parseable.conf</code>.</p>
      <InstallProxy mode={mode} />
      <p>Allow HTTPS to the proxy from approved clients only. For a proxy or load balancer on another host, bind the application ports on a private interface and limit inbound access to that proxy. Confirm the object-store and node-to-node endpoints stay private.</p>
    </>
  );
}
