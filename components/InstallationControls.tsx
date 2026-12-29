"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Tabs } from "fumadocs-ui/components/ui/tabs";
import { TabsContent, TabsList, TabsTrigger } from "fumadocs-ui/components/tabs";
import { Accordion } from "fumadocs-ui/components/accordion";
import { Accordion as AccordionRoot } from "fumadocs-ui/components/ui/accordion";
import type { Backend } from "./ProviderInfrastructure";

const storageLabels = {
  aws: { label: "Amazon S3", logo: "aws.svg", value: "s3" },
  s3: { label: "MinIO / S3-compatible", logo: "minio.svg", value: "s3-compatible" },
  gcp: { label: "Google Cloud", logo: "googlecloudstorage.svg", value: "gcs" },
  azure: { label: "Azure Blob", logo: "azure.svg", value: "azure" },
  railway: { label: "Railway Buckets", logo: "railway.svg", value: "railway" },
} as const;

export type StorageOption = {
  backend: Backend;
  configuration: ReactNode;
  deployment: ReactNode;
};

type AnchorSteps = Readonly<Record<string, string>>;

export function InstallSteps({ first, children, anchorSteps, anchorPrefixes }: {
  first?: string;
  children: ReactNode;
  anchorSteps?: AnchorSteps;
  anchorPrefixes?: AnchorSteps;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<string[]>(first ? [first] : []);
  const [target, setTarget] = useState<{ id: string }>();

  useEffect(() => {
    function openLinkedStep() {
      const id = window.location.hash.slice(1);
      if (!id) return;

      const prefix = anchorPrefixes && Object.keys(anchorPrefixes).find((name) => id.startsWith(name));
      const step = anchorSteps?.[id] ?? (prefix && anchorPrefixes?.[prefix]) ?? id;
      const header = document.getElementById(step);
      if (!header?.hasAttribute("data-accordion-value") || !root.current?.contains(header)) return;

      setOpen((current) => current.includes(step) ? current : [...current, step]);
      setTarget({ id });
    }

    function reopenCurrentLink(event: MouseEvent) {
      if (!(event.target instanceof Element) || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (link?.href === window.location.href) openLinkedStep();
    }

    openLinkedStep();
    window.addEventListener("hashchange", openLinkedStep);
    document.addEventListener("click", reopenCurrentLink);
    return () => {
      window.removeEventListener("hashchange", openLinkedStep);
      document.removeEventListener("click", reopenCurrentLink);
    };
  }, [anchorSteps, anchorPrefixes]);

  useEffect(() => {
    if (!target) return;
    const heading = document.getElementById(target.id);
    if (!heading || !root.current?.contains(heading)) return;

    // A deep-linked heading becomes reachable after its panel has expanded.
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      const animations = heading.closest('[role="region"]')?.getAnimations() ?? [];
      void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
        if (!cancelled) heading.scrollIntoView({ block: "start" });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [target]);

  return (
    <AccordionRoot ref={root} type="multiple" value={open} onValueChange={setOpen} className="rounded-xl border-fd-border [&_[data-accordion-value]]:scroll-mt-24">
      {children}
    </AccordionRoot>
  );
}

export function InstallStep({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <Accordion
      id={id}
      value={id}
      title={
        <span className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-md bg-fd-primary/10 text-xs font-semibold tabular-nums text-fd-primary">
            {number}
          </span>
          <span className="sr-only">Step {number}. </span>
          <span>{title}</span>
        </span>
      }
    >
      <div className="space-y-4 py-2 text-base/7">{children}</div>
    </Accordion>
  );
}

function StorageSelection({
  options,
  selected,
  onChange,
}: {
  options: StorageOption[];
  selected: Backend;
  onChange: (value: string) => void;
}) {
  if (options.length === 1) {
    return (
      <>
        <p><strong>{storageLabels[options[0].backend].label}</strong></p>
        {options[0].configuration}
      </>
    );
  }

  return (
    <>
      <p>Choose an object store. The installation step updates with its configuration.</p>
      <Tabs
        value={selected}
        onValueChange={onChange}
        className="my-4 overflow-visible rounded-none border-0 bg-transparent"
      >
        <TabsList
          aria-label="Object storage"
          className="grid h-auto w-full grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-1 overflow-visible rounded-xl border border-fd-border bg-fd-muted/60 p-1"
        >
          {options.map(({ backend }) => {
            const { label, logo } = storageLabels[backend];
            return (
              <TabsTrigger
                key={backend}
                value={backend}
                className="min-h-11 min-w-0 justify-center gap-2 rounded-lg border-0 px-2 py-2 text-center text-sm font-medium whitespace-normal transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary data-[state=active]:bg-fd-background data-[state=active]:text-fd-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-fd-border"
              >
                <img
                  src={"/docs/images/integrations/" + logo}
                  alt=""
                  width={16}
                  height={16}
                  className={"size-4 shrink-0 object-contain" + (backend === "railway" ? " dark:invert" : backend === "aws" ? " dark:rounded-sm dark:bg-white dark:p-px" : "")}
                />
                {label}
              </TabsTrigger>
            );
          })}
        </TabsList>
        {options.map(({ backend, configuration }) => (
          <TabsContent key={backend} value={backend} className="rounded-none bg-transparent px-0 pt-4 pb-0">
            {configuration}
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}

export type InstallationStep = {
  id: string;
  title: string;
} & (
  | { kind: "storage" | "deployment" }
  | { kind: "content"; content: ReactNode }
);

export function InstallationAccordion({ steps, options, anchorSteps }: {
  steps: InstallationStep[];
  options: StorageOption[];
  anchorSteps?: AnchorSteps;
}) {
  const [selected, setSelected] = useState<Backend>(options[0].backend);
  const active = options.find(({ backend }) => backend === selected) ?? options[0];

  useEffect(() => {
    const sync = () => {
      const storage = new URL(window.location.href).searchParams.get("storage");
      setSelected(options.find(({ backend }) => storageLabels[backend].value === storage)?.backend ?? options[0].backend);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [options]);

  function changeStorage(value: string) {
    const option = options.find(({ backend }) => backend === value);
    if (!option) return;
    setSelected(option.backend);

    const url = new URL(window.location.href);
    url.searchParams.set("storage", storageLabels[option.backend].value);
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
  }

  return (
    <InstallSteps first={steps[0].id} anchorSteps={anchorSteps}>
      {steps.map((step, index) => (
        <InstallStep key={step.id} id={step.id} number={index + 1} title={step.title}>
          {step.kind === "content"
            ? step.content
            : step.kind === "storage"
              ? <StorageSelection options={options} selected={active.backend} onChange={changeStorage} />
              : active.deployment}
        </InstallStep>
      ))}
    </InstallSteps>
  );
}
