import { enterpriseImage } from "../lib/install-runbook-templates";
import { InstallExample } from "./InstallExample";
import { config, type Backend } from "./ProviderInfrastructure";

const workdir = "/srv/parseable/deploy";
const quadletDirectory = "$HOME/.config/containers/systemd";

const roles = [
  { name: "prism", mode: "prism", port: 8000, endpoint: "P_PRISM_ENDPOINT" },
  { name: "query", mode: "query", port: 8010, endpoint: "P_QUERIER_ENDPOINT" },
  { name: "ingest", mode: "ingest", port: 8020, endpoint: "P_INGESTOR_ENDPOINT" },
] as const;

export function quadletFiles(backend: Backend) {
  return roles.map((role) => {
    const container = "parseable-" + role.name;
    const contents = [
      "[Unit]",
      "Description=Parseable Enterprise " + role.name,
      "ConditionPathIsMountPoint=/srv/parseable",
      ...(role.name === "prism" ? [] : [
        "Requires=parseable-prism.service",
        "After=parseable-prism.service",
      ]),
      "",
      "[Container]",
      "Image=" + enterpriseImage,
      "ContainerName=" + container,
      "Exec=parseable-enterprise " + config[backend].command,
      "Network=parseable.network",
      "NetworkAlias=" + container,
      "PublishPort=127.0.0.1:" + role.port + ":8000",
      "EnvironmentFile=" + workdir + "/parseable.env",
      "Environment=P_MODE=" + role.mode,
      "Environment=" + role.endpoint + "=" + container + ":8000",
      "Environment=P_STAGING_DIR=/data/staging",
      "Volume=" + workdir + "/data/" + role.name + "/staging:/data/staging:Z",
      "Volume=" + workdir + "/credentials:/run/parseable-credentials:ro,z",
      ...(role.name === "query" ? [
        "Environment=P_HOT_TIER_DIR=/data/hot-tier",
        "Volume=" + workdir + "/data/query/hot-tier:/data/hot-tier:Z",
      ] : []),
      "HealthCmd=wget -q --spider http://127.0.0.1:8000/api/v1/liveness",
      "HealthInterval=15s",
      "HealthRetries=8",
      "Notify=healthy",
      "",
      "[Service]",
      "Restart=on-failure",
      "TimeoutStartSec=180",
      "",
      "[Install]",
      "WantedBy=default.target",
    ].join("\n");
    return { filename: container + ".container", contents };
  });
}

export function QuadletRequirements() {
  return (
    <>
      <p>Use a Linux host with systemd, cgroup v2, and Podman 5.3 or later. Check Quadlet availability with the <a href="https://docs.podman.io/en/stable/markdown/podman-systemd.unit.5.html">Podman systemd unit reference</a>. Use the same non-root account for the entire installation.</p>
      <InstallExample>{[
        "podman version",
        "podman info --format '{{.Host.CgroupsVersion}}'",
        "systemctl --user status",
      ].join("\n")}</InstallExample>
      <p>The cgroup version should be <code>v2</code>. Install a supported Podman package using your distribution's repository if the installed version lacks Quadlet or health-based readiness. Allow outbound access to Quay and the object store and keep the published backend ports on loopback.</p>
    </>
  );
}

export function InstallQuadlet({ backend }: { backend: Backend }) {
  return (
    <>
      <ol>
        <li>From the persistent working directory, create independent staging directories for the roles and a hot-tier directory for the querier. Set their ownership inside Podman's rootless user namespace.</li>
        <li>Create the Quadlet directory in your user's systemd configuration. Put the unit files below in this directory.</li>
      </ol>
      <InstallExample>{[
        "cd " + workdir,
        "mkdir -p data/prism/staging data/query/staging data/query/hot-tier data/ingest/staging",
        "podman unshare chown 10001:10001 \\",
        "  data/prism/staging data/query/staging data/query/hot-tier data/ingest/staging",
        "mkdir -p \"" + quadletDirectory + "\"",
      ].join("\n")}</InstallExample>
      <p>Save this file as <code>parseable.network</code>. The role containers use this network for DNS and internal HTTP connections.</p>
      <InstallExample lang="ini">{"[Network]\nNetworkName=parseable-internal"}</InstallExample>
      <p>Save each container unit with the filename shown below. The services use the object-store credentials from step 3. Query and ingest wait for Prism's health check. On hosts that reject SELinux volume labels, remove <code>:Z</code> and replace <code>:ro,z</code> with <code>:ro</code>.</p>
      {quadletFiles(backend).map(({ filename, contents }) => (
        <section key={filename}>
          <h4>{filename}</h4>
          <InstallExample lang="ini">{contents}</InstallExample>
        </section>
      ))}
      <p>Reload the systemd user manager and start the generated services. The <code>WantedBy</code> entries arrange startup when the user manager starts. To keep the services up after logout and start them at boot, enable lingering for the deployment user with <code>sudo loginctl enable-linger "$USER"</code>.</p>
      <InstallExample>{[
        "systemctl --user daemon-reload",
        "systemctl --user start parseable-prism.service parseable-query.service parseable-ingest.service",
        "systemctl --user status parseable-prism.service parseable-query.service parseable-ingest.service",
        "journalctl --user -u parseable-prism.service -n 100",
      ].join("\n")}</InstallExample>
      <p>If a unit is missing, check the Quadlet directory and Podman version. If it is skipped, verify that <code>/srv/parseable</code> is mounted. If Prism fails its health check, inspect its journal and check storage connectivity and permissions before restarting the role services.</p>
    </>
  );
}
