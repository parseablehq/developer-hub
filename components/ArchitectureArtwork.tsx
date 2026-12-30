import type { ReactNode } from "react";

export function ArchitectureCanvas({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 -17 560 577"
      width="560"
      height="577"
      fontSize="12"
      fontWeight="500"
      textAnchor="middle"
      dominantBaseline="central"
      role="group"
      aria-label={label}
    >
      {children}
    </svg>
  );
}

const platformColors = {
  blue: { outline: "#6887be", left: "#dce8fb", right: "#e8f0fd", top: "#f3f7ff" },
  light: { outline: "#6e86ba", left: "#dee8f9", right: "#e9f0fc", top: "#f4f7fe" },
  white: { outline: "#3d3d3d", left: "#fff", right: "#fff", top: "#fff" },
};

export function ArchitecturePlatform({ y = 0, tone = "blue" }: { y?: number; tone?: keyof typeof platformColors }) {
  const { outline, left, right, top } = platformColors[tone];

  return (
    <g transform={`translate(0 ${y})`} stroke={`var(--architecture-platform-outline, ${outline})`} strokeLinejoin="round">
      <polygon points="64,0 280,70 280,88 64,18" fill={`var(--architecture-platform-left, ${left})`} />
      <polygon points="496,0 280,70 280,88 496,18" fill={`var(--architecture-platform-right, ${right})`} />
      <polygon points="64,0 280,-70 496,0 280,70" fill={`var(--architecture-platform-top, ${top})`} />
    </g>
  );
}

export function ArchitectureNodeShape() {
  return (
    <g stroke="#3d3d3d" strokeLinejoin="round">
      <path d="M-7 -40 0 -38V0L-7 -2Z" fill="#e5e9f4" />
      <path d="M-7 -40 52 -59 59 -57 0 -38Z" fill="#ffffff" />
      <path d="M0 -38 59 -57V-19L0 0Z" fill="#ffffff" />
    </g>
  );
}

export function ArchitectureInterfaceShape() {
  return (
    <g stroke="#7e97c7" strokeLinejoin="round">
      <polygon points="-55,-6.8 21,17.8 21,21.8 -55,-2.8" fill="#b9cbef" />
      <polygon points="55,6.8 21,17.8 21,21.8 55,10.8" fill="#c9d9f7" />
      <polygon points="-21,-17.8 55,6.8 21,17.8 -55,-6.8" fill="#dfeafd" />
    </g>
  );
}

export function ArchitectureStorageGrid() {
  return (
    <g transform="translate(0 12)" fill="none" stroke="#c9c9c9">
      <polygon points="280,386.8 327.5,402.2 280,417.6 232.5,402.2" />
      <polygon points="221.7,405.7 269.2,421.1 221.7,436.5 174.2,421.1" />
      <polygon points="163.4,424.6 210.9,440 163.4,455.4 115.8,440" />
      <polygon points="338.3,405.7 385.8,421.1 338.3,436.5 290.8,421.1" />
      <polygon points="280,424.6 327.5,440 280,455.4 232.5,440" />
      <polygon points="221.7,443.5 269.2,458.9 221.7,474.3 174.2,458.9" />
      <polygon points="396.6,424.6 444.2,440 396.6,455.4 349.1,440" />
      <polygon points="338.3,443.5 385.8,458.9 338.3,474.3 290.8,458.9" />
      <polygon points="280,462.4 327.5,477.8 280,493.2 232.5,477.8" />
    </g>
  );
}

export function ArchitectureConnectors({ points, activeLayer }: { points: Record<string, number>; activeLayer: string | null }) {
  return (
    <g className="architecture-layer-connectors" pointerEvents="none" aria-hidden="true">
      {Object.entries(points).map(([id, y]) => (
        <g key={id} data-active={activeLayer === id}>
          <circle cx="501" cy={y} r="2.5" fill="currentColor" />
          <line x1="506" x2="560" y1={y} y2={y} stroke="currentColor" strokeDasharray="1.5 2.5" />
        </g>
      ))}
    </g>
  );
}
