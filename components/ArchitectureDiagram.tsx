"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

export type ArchitectureDetail = {
  href: string;
  title: string;
  description: string;
};

type ArchitectureDiagramProps = {
  details: Record<string, ArchitectureDetail>;
  panelLabel: string;
  caption: string;
  className: string;
  artwork: (activeLayer: string | null) => ReactNode;
};

function layerFromTarget(target: EventTarget | null) {
  return target instanceof Element
    ? target.closest("[data-layer]")?.getAttribute("data-layer") ?? null
    : null;
}

export function ArchitectureDiagram({ details, panelLabel, caption, className, artwork }: ArchitectureDiagramProps) {
  const [hoveredLayer, setHoveredLayer] = useState<string | null>(null);
  const [focusedLayer, setFocusedLayer] = useState<string | null>(null);
  const activeLayer = hoveredLayer ?? focusedLayer;

  return (
    <figure className={`architecture-diagram ${className}`}>
      <div
        className="architecture-layers"
        onPointerOver={(event) => {
          if (event.pointerType !== "touch") setHoveredLayer(layerFromTarget(event.target));
        }}
        onPointerLeave={() => setHoveredLayer(null)}
        onFocus={(event) => {
          setFocusedLayer(layerFromTarget(event.target));
          setHoveredLayer(null);
        }}
        onBlur={(event) => setFocusedLayer(layerFromTarget(event.relatedTarget))}
      >
        <div className="architecture-layer-art">{artwork(activeLayer)}</div>
        <ol className="architecture-layer-panel" aria-label={panelLabel} role="list">
          {Object.entries(details).map(([id, { href, title, description }]) => {
            const Control = href.startsWith("#") ? "a" : Link;
            return (
              <li key={id} data-layer={id} data-active={activeLayer === id}>
                <Control href={href} className="architecture-layer-control">
                  <strong>{title}</strong>
                  <span>{description}</span>
                </Control>
              </li>
            );
          })}
        </ol>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
