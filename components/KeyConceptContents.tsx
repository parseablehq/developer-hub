"use client";

import { useActiveAnchor, type TOCItemType } from "fumadocs-core/toc";
import { List } from "lucide-react";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function KeyConceptContents({ items }: { items: TOCItemType[] }) {
  const [open, setOpen] = useState(false);
  const activeAnchor = useActiveAnchor();
  const firstDepth = Math.min(...items.map(({ depth }) => depth));
  const sectionLinks = (
    <ul className="space-y-0.5 text-sm leading-5">
      {items.map(({ url, title, depth }) => (
        <li key={url} style={{ paddingInlineStart: 12 * (depth - firstDepth) }}>
          <a
            href={url}
            aria-current={url.slice(1) === activeAnchor ? "location" : undefined}
            onClick={() => setOpen(false)}
            className="block rounded-md px-2 py-1.5 text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fd-primary aria-[current=location]:bg-fd-primary/10 aria-[current=location]:font-medium aria-[current=location]:text-fd-primary"
          >
            {title}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <nav
        aria-label="Table of contents"
        className="key-concept-contents hidden border-s border-fd-border ps-2 lg:block xl:hidden"
      >
        <p className="mb-2 px-2 text-sm font-medium text-fd-foreground">On this page</p>
        {sectionLinks}
      </nav>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Table of contents"
            className="key-concept-contents-trigger fixed right-4 bottom-4 z-20 inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-card px-3 py-2 text-sm font-medium text-fd-card-foreground shadow-sm hover:bg-fd-accent focus-visible:outline-2 focus-visible:outline-fd-primary lg:hidden"
          >
            <List aria-hidden="true" className="size-4" />
            Contents
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="end"
          sideOffset={8}
          aria-label="Table of contents"
          className="w-64 max-w-[calc(100vw-2rem)] bg-fd-popover lg:hidden"
        >
          <nav aria-label="Sections on this page">
            <p className="px-2 py-1.5 text-sm font-medium text-fd-foreground">On this page</p>
            {sectionLinks}
          </nav>
        </PopoverContent>
      </Popover>
    </>
  );
}
