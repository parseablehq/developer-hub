"use client";

import Link from "next/link";
import { ArchitectureDiagram } from "./ArchitectureDiagram";
import {
  ArchitectureCanvas,
  ArchitectureConnectors,
  ArchitectureInterfaceShape,
  ArchitectureNodeShape,
  ArchitecturePlatform,
  ArchitectureStorageGrid,
} from "./ArchitectureArtwork";

const layers = {
  observability: {
    connectorY: 92,
    href: "#full-stack-observability",
    title: "Full-stack observability",
    description: "Dashboards, alerts, anomaly detection, APM, error tracking, reports, OIDC, and row-level security.",
  },
  engine: {
    connectorY: 212,
    href: "#parseable-data-lake-engine",
    title: "Parseable data lake engine",
    description: "Ingestors write to object storage. Query nodes read from local cache or object storage.",
  },
  formats: {
    connectorY: 332,
    href: "#open-data-formats",
    title: "Open data formats",
    description: "Parquet and Vortex are file formats. Parseable Table Format and Apache Iceberg manage tables.",
  },
  storage: {
    connectorY: 452,
    href: "#object-storage",
    title: "Object storage",
    description: "Store telemetry in object storage on a public or private cloud.",
  },
};

const connectorPositions = Object.fromEntries(Object.entries(layers).map(([id, layer]) => [id, layer.connectorY]));

export function ArchitectureLayers() {
  return (
    <ArchitectureDiagram
      className="architecture-data-lake"
      details={layers}
      panelLabel="Architecture layers"
      caption="Select a layer or labeled component for details."
      artwork={(activeLayer) => <ArchitectureArtwork activeLayer={activeLayer} />}
    />
  );
}

function ArchitectureArtwork({ activeLayer }: { activeLayer: string | null }) {
  return (
    <ArchitectureCanvas label="Parseable data lake architecture showing observability tools, ingestion and query nodes, local cache, open file and table formats, and object storage.">
      <defs>
        <g id="architecture-node">
          <ArchitectureNodeShape />
        </g>
        <g id="architecture-ingestor-panel">
          <use href="#architecture-node" />
          <path d="M8 -29 50 -42.6V-37.6L8 -24Z" fill="#dbe8ff" />
          <path d="M9 -17 14 -18.6M19 -20.2 50 -30.3M9 -10 14 -11.6M19 -13.2 50 -23.3" fill="none" stroke="#6890d9" strokeLinecap="round" />
        </g>
        <g id="architecture-querier-panel">
          <use href="#architecture-node" />
          <path d="M8 -29 24 -34.2V-17.2L8 -12ZM29 -35.8 50 -42.6V-36.6L29 -29.8ZM29 -24.8 50 -31.6V-25.6L29 -18.8Z" fill="#e3e0ff" />
          <path d="M8 -8 50 -21.6" fill="none" stroke="#a99edc" strokeLinecap="round" />
        </g>
        <g id="architecture-file-format-box" stroke="var(--format-outline)" strokeLinejoin="round">
          <path d="M0 0 80 25.9V30.9L0 5Z" fill="var(--format-left)" />
          <path d="M80 25.9 264 -33.7V-28.7L80 30.9Z" fill="var(--format-right)" />
          <path d="M0 0 184 -59.6 264 -33.7 80 25.9Z" fill="var(--format-top)" />
        </g>
        <g id="architecture-blue-platform">
          <ArchitecturePlatform />
        </g>
        <g id="architecture-interface-tile">
          <ArchitectureInterfaceShape />
        </g>
      </defs>
      <g strokeLinejoin="round">
        <a
          href={layers.storage.href}
          aria-label="Object storage layer"
          data-layer="storage"
          data-active={activeLayer === "storage"}
        >
          <ArchitecturePlatform y={452} tone="white" />
          <ArchitectureStorageGrid />
        </a>
        <g data-layer="formats" data-active={activeLayer === "formats"} transform="translate(0 -14)">
          <a href={layers.formats.href} aria-label="Open data formats layer">
            <use href="#architecture-blue-platform" y="346" />
            <g fill="#2d4c81">
              <text transform="translate(172 390) skewY(18)">Parseable Table Format</text>
              <text transform="translate(388 390) skewY(-18)">Apache Iceberg Format</text>
            </g>
          </a>
          <a href={layers.formats.href} aria-label="Parquet file format" className="architecture-parquet">
            <use href="#architecture-file-format-box" x="96" y="341" />
            <text transform="translate(228 329) skewY(18)" dominantBaseline="alphabetic" fill="currentColor">Parquet</text>
          </a>
          <Link href="/enterprise/vortex" aria-label="Vortex dataset storage" className="architecture-vortex">
            <use href="#architecture-file-format-box" x="200" y="374.7" />
            <text transform="translate(332 363) skewY(18)" dominantBaseline="alphabetic" fill="currentColor">Vortex</text>
          </Link>
        </g>
        <g data-layer="engine" data-active={activeLayer === "engine"} transform="translate(0 4)">
          <a href={layers.engine.href} aria-label="Parseable data lake engine layer">
            <use href="#architecture-blue-platform" y="208" />
          </a>
          <a href="#ingestion" aria-label="Ingestors">
            <use href="#architecture-ingestor-panel" x="122" y="216" />
            <use href="#architecture-ingestor-panel" x="144" y="223" />
            <use href="#architecture-ingestor-panel" x="166" y="230" />
            <text transform="translate(172 252) skewY(18)" fill="#2d4c81">Ingestors</text>
          </a>
          <Link href="/user-guide/smart-cache" aria-label="Smart Cache">
            <g transform="translate(560 0) scale(-1 1)" stroke="#9c8cce">
              <path d="M103 210 214 245.5V250.5L103 215Z" fill="#d7cef1" />
              <path d="M214 245.5 292 220.5V225.5L214 250.5Z" fill="#c7baec" />
              <path d="M103 210 181 185 292 220.5 214 245.5Z" fill="#ede8fa" />
            </g>
            <text transform="translate(325 231) skewY(18)" dominantBaseline="alphabetic" fill="#534080">Cache</text>
          </Link>
          <a href="#query" aria-label="Queriers">
            <g transform="translate(560 0) scale(-1 1)">
              <use href="#architecture-querier-panel" x="131" y="213" />
              <use href="#architecture-querier-panel" x="153" y="220" />
              <use href="#architecture-querier-panel" x="175" y="227" />
            </g>
            <text transform="translate(388 252) skewY(-18)" fill="#2d4c81">Queriers</text>
          </a>
        </g>
        <g data-layer="observability" data-active={activeLayer === "observability"} dominantBaseline="alphabetic">
          <a href={layers.observability.href} aria-label="Full-stack observability layer">
            <ArchitecturePlatform y={92} tone="light" />
            <text transform="matrix(1 0.3241 0 1 172.0 140.0)" fontSize="12" fill="#314b7c">Native observability</text>
            <text transform="matrix(1 -0.3241 0 1 388.0 140.0)" fontSize="12" fill="#314b7c">Open interfaces</text>
          </a>
          <Link href="/user-guide/dashboards" aria-label="Dashboards">
            <polygon points="259,60 266,62.2 266,24.2 259,22" fill="#e6e9f3" stroke="#3d3d3d" strokeWidth="1" />
            <polygon points="259,22 266,24.2 324.3,5.3 317.4,3.1" fill="#ffffff" stroke="#3d3d3d" strokeWidth="1" />
            <polygon points="266,62.2 324.3,43.3 324.3,5.3 266,24.2" fill="#ffffff" stroke="#3d3d3d" strokeWidth="1" />
            <g transform="matrix(1 -0.3241 0 1 266.0 24.2)">
              <rect x="5" y="5" width="48.32" height="5" rx="1" fill="#d9e4fd" />
              <rect x="5" y="13" width="23" height="20" rx="1" fill="none" stroke="#c3d2f3" />
              <rect x="8.0" y="24" width="3" height="7" fill="#90a7e0" />
              <rect x="12.6" y="20" width="3" height="11" fill="#90a7e0" />
              <rect x="17.2" y="22" width="3" height="9" fill="#90a7e0" />
              <rect x="21.8" y="16" width="3" height="15" fill="#4766c4" />
              <rect x="31" y="13" width="22.32" height="20" rx="1" fill="none" stroke="#c3d2f3" />
              <circle cx="42.16" cy="23" r="5.500" fill="none" stroke="#90a7e0" strokeWidth="3.500" />
              <path d="M42.16 17.500a5.500 5.500 0 0 1 5.500 5.500" fill="none" stroke="#4766c4" strokeWidth="3.500" />
              <text x="25.65" y="49" fontSize="10.5" fill="#314b7c">Dashboards</text>
            </g>
          </Link>
          <Link href="/user-guide/alerting/anomaly" aria-label="Anomaly detection">
            <polygon points="191,82.1 197.9,84.3 197.9,46.3 191,44.1" fill="#e6e9f3" stroke="#3d3d3d" strokeWidth="1" />
            <polygon points="191,44.1 197.9,46.3 256.2,27.4 249.3,25.2" fill="#ffffff" stroke="#3d3d3d" strokeWidth="1" />
            <polygon points="197.9,84.3 256.2,65.4 256.2,27.4 197.9,46.3" fill="#ffffff" stroke="#3d3d3d" strokeWidth="1" />
            <g transform="matrix(1 -0.3241 0 1 197.9 46.3)">
              <path d="M5 19C14 13 22 16 30 14S46 13 53.32 11V23C46 25 40 25 30 26S14 25 5 30z" fill="#d9e4fd" />
              <path d="M5 25L12 21 19 23 26 20 32 21 38 7 43 19 53.32 17" fill="none" stroke="#4766c4" strokeWidth="1.500" strokeLinejoin="round" />
              <circle cx="38" cy="7.500" r="3.200" fill="#e5484d" stroke="#fff" />
              <text x="29.15" y="49" fontSize="10.5" fill="#314b7c">Anomaly</text>
            </g>
          </Link>
          <Link href="/user-guide/alerting" aria-label="Alerts">
            <polygon points="123,104.1 129.9,106.4 129.9,68.4 123,66.1" fill="#e6e9f3" stroke="#3d3d3d" strokeWidth="1" />
            <polygon points="123,66.1 129.9,68.4 188.2,49.5 181.3,47.2" fill="#ffffff" stroke="#3d3d3d" strokeWidth="1" />
            <polygon points="129.9,106.4 188.2,87.5 188.2,49.5 129.9,68.4" fill="#ffffff" stroke="#3d3d3d" strokeWidth="1" />
            <g transform="matrix(1 -0.3241 0 1 129.9 68.4)">
              <circle cx="17" cy="18.5" r="11.500" fill="#d9e4fd" />
              <path d="M11 22.5h12l-1.700-2.200V17.0a4.300 4.300 0 0 0-8.600 0v3.300zM15.3 24.7h3.400" fill="none" stroke="#4766c4" strokeWidth="1.400" strokeLinejoin="round" strokeLinecap="round" />
              <circle cx="23.5" cy="11.0" r="3.200" fill="#e5484d" stroke="#fff" />
              <rect x="34" y="10" width="18.32" height="3.500" rx="1" fill="#90a7e0" />
              <rect x="34" y="17.5" width="14.32" height="3.500" rx="1" fill="#d9e4fd" />
              <rect x="34" y="25" width="16.32" height="3.500" rx="1" fill="#d9e4fd" />
              <text x="29.15" y="49" fontSize="10.5" fill="#314b7c">Alerts</text>
            </g>
          </Link>
          <g fontSize="11" dominantBaseline="central" fill="#314b7c">
            <Link href="/ingest-data/otel" aria-label="OpenTelemetry">
              <g transform="translate(377.6 86.8)">
                <use href="#architecture-interface-tile" />
                <text transform="skewY(18)">OTel</text>
              </g>
            </Link>
            <Link href="/pb-cli" aria-label="Parseable CLI">
              <g transform="translate(328.6 102.7)">
                <use href="#architecture-interface-tile" />
                <text transform="skewY(18)">CLI</text>
              </g>
            </Link>
            <Link href="/mcp" aria-label="MCP server">
              <g transform="translate(279.6 118.6)">
                <use href="#architecture-interface-tile" />
                <text transform="skewY(18)">MCP</text>
              </g>
            </Link>
          </g>
        </g>
      </g>
      <ArchitectureConnectors points={connectorPositions} activeLayer={activeLayer} />
    </ArchitectureCanvas>
  );
}
