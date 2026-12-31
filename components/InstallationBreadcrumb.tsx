import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { source } from "@/lib/source";

const installation = ["self-hosted", "installation"];
const installationUrl = `/${installation.join("/")}`;
const guideLabels: Record<string, string> = {
  helm: "Helm",
  operator: "Operator",
  compose: "Compose",
  standalone: "Standalone",
};
const folderLabels: Record<string, string> = {
  distributed: "Distributed",
  standalone: "Standalone",
};

function breadcrumbTitle(title: string) {
  return title.replace(/^(?:Install with (?:the )?|Deploy on )/, "");
}

export async function InstallationBreadcrumb({ slugs, title }: { slugs: string[]; title: string }) {
  const [section, subpage, guide] = slugs.slice(installation.length);
  let currentTitle = breadcrumbTitle(title);
  const items: { label: ReactNode; href?: string }[] = [
    { label: "Enterprise" },
    { label: "Installation", href: installationUrl },
  ];

  if (section === "guides" && guide) {
    const provider = source.getPage([...installation, "providers", subpage]);
    const [runtime, ...variant] = guide.split("-");
    if (provider) {
      items.push({ label: breadcrumbTitle(provider.data.title), href: provider.url });
      const { toc } = await provider.data.load();
      const method = toc.find(({ url }) => url === `#${runtime}`);
      if (method) {
        items.push({ label: method.title, href: `${provider.url}${method.url}` });
        currentTitle = guideLabels[variant.join("-")] ?? currentTitle;
      }
    }
  } else if (section !== "providers" && subpage) {
    const parent = source.getPage([...installation, section]);
    if (parent) {
      items.push({ label: breadcrumbTitle(parent.data.title), href: parent.url });
    } else if (folderLabels[section]) {
      items.push({ label: folderLabels[section] });
    }
  }

  if (section) items.push({ label: currentTitle });

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex list-none flex-wrap items-center gap-1.5 text-sm text-fd-muted-foreground">
        {items.map(({ label, href }, index) => {
          const current = index === items.length - 1;
          return (
            <li key={index} className="flex min-w-0 items-center gap-1.5">
              {index > 0 && <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 rtl:rotate-180" />}
              {current ? (
                <span aria-current="page" className="font-medium text-fd-primary">{label}</span>
              ) : href ? (
                <Link href={href} className="transition-opacity hover:opacity-80">{label}</Link>
              ) : (
                <span>{label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
