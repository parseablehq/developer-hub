"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArchitectureCanvas,
  ArchitectureConnectors,
  ArchitectureInterfaceShape,
  ArchitectureNodeShape,
  ArchitecturePlatform,
  ArchitectureStorageGrid,
} from "./ArchitectureArtwork";
import { ArchitectureDiagram, type ArchitectureDetail } from "./ArchitectureDiagram";

type WorkflowStage = ArchitectureDetail & {
  edgeLabels: [string, string];
  artwork: ReactNode;
};

type Workflow = {
  panelLabel: string;
  caption: string;
  artworkLabel: string;
  stages: Record<string, WorkflowStage>;
};

const workflows: Record<"ingestion" | "query", Workflow> = {
  ingestion: {
    panelLabel: "Ingestion workflow stages",
    caption: "Ingestion workflow for Parquet on Amazon S3.",
    artworkLabel: "Telemetry flows from HTTP or Kafka through parsing, local Arrow staging, and background sync to Amazon S3.",
    stages: {
      parse: {
        title: "Validate and parse",
        description: "The ingestor validates access, detects the schema, and converts incoming events to Apache Arrow.",
        href: "/ingestion-reference#log-processing",
        edgeLabels: ["Input interfaces", "Access and schema"],
        artwork: (
          <>
            <DataPath from={[246, 32]} to={[317, 9]} />
            <InterfaceTile x={151} y={1}>HTTP</InterfaceTile>
            <InterfaceTile x={212} y={21}>Kafka</InterfaceTile>
            <ProcessPanel x={320} y={24} kind="parse" label="Parser" />
          </>
        ),
      },
      stage: {
        title: "Stage Arrow files",
        description: "The ingestor writes Arrow files to its local staging disk before acknowledging the request.",
        href: "/ingestion-reference#staging",
        edgeLabels: ["Arrow files", "Local staging disk"],
        artwork: (
          <>
            <DataPath from={[244, 21]} to={[312, -1]} />
            <DataStack x={127} y={11} label="Arrow" tone="blue" />
            <DataStack x={304} y={10} label="Staging" tone="lavender" />
          </>
        ),
      },
      sync: {
        title: "Background sync",
        description: "A background job converts the staged Arrow data to Parquet in this example, creates query metadata, and uploads both.",
        href: "/architecture#open-data-formats",
        edgeLabels: ["Sync job", "Data and metadata"],
        artwork: (
          <>
            <DataPath from={[214, 33]} to={[256, 20]} />
            <ProcessPanel x={144} y={27} kind="sync" />
            <DataStack x={314} y={-5} label="Metadata" tone="green" depth={1} />
            <DataStack x={254} y={16} label="Parquet" tone="blue" depth={2} />
          </>
        ),
      },
      store: {
        title: "Object storage",
        description: "Amazon S3 stores the Parquet files and metadata that query and search nodes use.",
        href: "/storage/awss3",
        edgeLabels: ["Amazon S3", "Query and search"],
        artwork: (
          <>
            <DataPath from={[194, 17]} to={[298, -17]} />
            <StorageBucket x={158} y={12} />
            <DataStack x={297} y={8} label="Parquet" tone="blue" depth={2} />
          </>
        ),
      },
    },
  },
  query: {
    panelLabel: "Query workflow stages",
    caption: "Query workflow for Parquet with an SSD cache and Amazon S3.",
    artworkLabel: "A SQL query is planned, matched to Parquet files using metadata, and answered from cached data or object storage as JSON.",
    stages: {
      plan: {
        title: "Plan the query",
        description: "The query node parses PostgreSQL-compatible SQL and applies the start and end timestamps.",
        href: "/api/v1/queryLogStream",
        edgeLabels: ["Query API", "Query parser"],
        artwork: (
          <>
            <DataPath from={[246, 32]} to={[317, 9]} />
            <InterfaceTile x={151} y={1}>SQL</InterfaceTile>
            <InterfaceTile x={212} y={21}>Time range</InterfaceTile>
            <ProcessPanel x={320} y={24} kind="query" label="Query plan" />
          </>
        ),
      },
      metadata: {
        title: "Look up metadata",
        description: "The node checks local metadata first and falls back to object storage. Filters and time bounds narrow the Parquet files to read.",
        href: "/key-concepts/query#how-does-it-work",
        edgeLabels: ["Metadata lookup", "File selection"],
        artwork: (
          <>
            <DataPath from={[244, 21]} to={[312, -1]} />
            <DataStack x={126} y={11} label="Manifests" tone="blue" depth={2} />
            <DataStack x={298} y={8} label="Parquet footers" tone="green" depth={2} />
          </>
        ),
      },
      read: {
        title: "Read Parquet data",
        description: "When Smart Cache is enabled, the node reads cached files from its SSD and fetches missing data from object storage.",
        href: "/user-guide/smart-cache",
        edgeLabels: ["Smart Cache", "Object storage"],
        artwork: (
          <>
            <DataPath from={[251, 23]} to={[350, -8]} />
            <DataStack x={127} y={11} label="SSD cache" tone="lavender" />
            <StorageBucket x={379} y={12} />
          </>
        ),
      },
      respond: {
        title: "Return results",
        description: "The Query API returns the matching records as JSON and can include the field names.",
        href: "/key-concepts/query#response-fields-information-with-query-results",
        edgeLabels: ["JSON response", "Result set"],
        artwork: (
          <>
            <DataPath from={[220, 25]} to={[309, -3]} />
            <ProcessPanel x={145} y={28} kind="json" />
            <DataStack x={297} y={8} label="Records" tone="blue" depth={2} />
          </>
        ),
      },
    },
  },
};

export function ArchitectureWorkflow({ kind }: { kind: keyof typeof workflows }) {
  const workflow = workflows[kind];

  return (
    <ArchitectureDiagram
      className="architecture-workflow"
      details={workflow.stages}
      panelLabel={workflow.panelLabel}
      caption={workflow.caption}
      artwork={(activeLayer) => <WorkflowArtwork workflow={workflow} activeLayer={activeLayer} />}
    />
  );
}

function WorkflowArtwork({ workflow, activeLayer }: { workflow: Workflow; activeLayer: string | null }) {
  const stages = Object.entries(workflow.stages).map(([id, stage], index) => ({ id, stage, index, y: 92 + index * 120 }));
  const connectors = Object.fromEntries(stages.map(({ id, y }) => [id, y]));

  return (
    <ArchitectureCanvas label={workflow.artworkLabel}>
      {[...stages].reverse().map(({ id, stage, index, y }) => (
        <Link key={id} href={stage.href} data-layer={id} data-active={activeLayer === id} aria-label={stage.title}>
          <ArchitecturePlatform y={y} tone={index === 3 ? "white" : index === 0 ? "light" : "blue"} />
          {index === 3 && <ArchitectureStorageGrid />}
          <g transform={`translate(0 ${y})`} aria-hidden="true">
            {index < 3 && <DataPath from={[76, 28]} to={[76, 89]} />}
            {stage.artwork}
            <g fill="#314b7c">
              <text transform="translate(172 44) skewY(18)">{stage.edgeLabels[0]}</text>
              <text transform="translate(388 44) skewY(-18)">{stage.edgeLabels[1]}</text>
            </g>
          </g>
        </Link>
      ))}
      <ArchitectureConnectors points={connectors} activeLayer={activeLayer} />
    </ArchitectureCanvas>
  );
}

function DataPath({ from, to }: { from: [number, number]; to: [number, number] }) {
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]) * 180 / Math.PI;

  return (
    <g fill="none" stroke="var(--architecture-platform-outline, #7892c1)" strokeLinejoin="round" strokeLinecap="round" pointerEvents="none">
      <path d={`M${from.join(" ")}L${to.join(" ")}`} strokeDasharray="2 3" />
      <path d="M-4 -3 0 0 -4 3" transform={`translate(${to.join(" ")}) rotate(${angle})`} />
    </g>
  );
}

function InterfaceTile({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ArchitectureInterfaceShape />
      <text transform="skewY(18)" fill="#314b7c" fontSize="11">{children}</text>
    </g>
  );
}

const processScreens = {
  parse: <path d="M9 12h10l8 6h18m-36 6h10l8-6m12-4 6 4-6 4" />,
  query: <path d="M10 12l7 6-7 6m12 0h12m6-12h8m-8 6h8" />,
  sync: <path d="M12 15h34m-5-4 5 4-5 4m5 5H12m5-4-5 4 5 4" />,
  json: <path d="M19 10h-4v6l-4 3 4 3v6h4m20-18h4v6l4 3-4 3v6h-4M24 16h10m-10 6h10" />,
};

function ProcessPanel({ x, y, kind, label }: { x: number; y: number; kind: keyof typeof processScreens; label?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ArchitectureNodeShape />
      <g transform="matrix(1 -0.3241 0 1 0 -38)">
        <rect x="5" y="5" width="49" height="28" rx="1.5" fill={kind === "query" ? "#eeeafd" : "#e9f0ff"} />
        <g fill="none" stroke="#4766c4" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {processScreens[kind]}
        </g>
      </g>
      {label && <text transform="translate(30 -1) skewY(-18)" fontSize="11" fill="#314b7c">{label}</text>}
    </g>
  );
}

const stackColors = {
  blue: { outline: "#7898cb", top: "#dceaff", left: "#b5ccf2", right: "#c5dafa", text: "#294c80" },
  lavender: { outline: "#9c8cce", top: "#ede8fa", left: "#d7cef1", right: "#c7baec", text: "#534080" },
  green: { outline: "#76a69e", top: "#dcefee", left: "#b5d8d1", right: "#c5e4de", text: "#285b55" },
};

function DataStack({ x, y, label, tone, depth = 3 }: { x: number; y: number; label: string; tone: keyof typeof stackColors; depth?: number }) {
  const colors = stackColors[tone];

  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: depth }, (_, index) => (
        <g key={index} transform={`translate(0 ${-index * 6})`} stroke={colors.outline} strokeLinejoin="round">
          <path d="M0 0 57 19v5L0 5Z" fill={colors.left} />
          <path d="M57 19 135-6v5L57 24Z" fill={colors.right} />
          <path d="M0 0 78-25 135-6 57 19Z" fill={colors.top} />
        </g>
      ))}
      <text transform={`translate(67 ${-3 - (depth - 1) * 6}) skewY(18)`} fill={colors.text} fontSize="11">{label}</text>
    </g>
  );
}

function StorageBucket({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#76a69e" strokeLinejoin="round">
      <path d="M-29-28h58L23 0C23 10-23 10-23 0Z" fill="#dcefee" />
      <path d="M-29-28h29V7C-11 7-23 4-23 0Z" fill="#c5e4de" stroke="none" />
      <ellipse cy="-28" rx="29" ry="8" fill="#f1f9f7" />
      <ellipse cy="-28" rx="22" ry="5" fill="#dcefee" stroke="#a7c8c1" />
      <path d="M-26-13C-19-5 19-5 26-13" fill="none" stroke="#a7c8c1" />
      <text y="-10" stroke="none" fill="#285b55" fontSize="11">S3</text>
    </g>
  );
}
