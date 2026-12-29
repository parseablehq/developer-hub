import { source } from "@/lib/source";
import {
  DocsPage,
  DocsBody,
  DocsTitle,
} from "fumadocs-ui/page";
import { notFound, redirect } from "next/navigation";
import { createRelativeLink } from "fumadocs-ui/mdx";
import { getMDXComponents } from "@/mdx-components";
import { CopyPageDropdown } from "@/components/CopyPageDropdown";
import { Feedback } from "@/components/feedback/client";
import { onPageFeedbackAction } from "@/components/feedback/actions";
import { InstallationSupport } from "@/components/InstallationSupport";
import { KeyConceptContents } from "@/components/KeyConceptContents";
import { MdxLink } from "@/components/MdxLink";
import { getPageDescription } from "@/lib/page-metadata";

const installationGuides = new Set([
  "get-started",
  "editions/cloud",
  "self-hosted/observability-as-code",
  "storage/awss3",
  "pb-cli/install",
  "mcp",
  "ingest-data/auto-instrumentation",
  "ingest-data/containers/kubernetes",
  "integrations/visualization/apache-superset",
]);

export default async function Page(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  const params = await props.params;

  // Fumadocs represents the index page with an empty slug array. Optional
  // catch-all routes provide `undefined` for the root request, so normalize it
  // before looking up the page.
  const page = source.getPage(params.slug ?? []);
  if (!page) notFound();

  const MDXContent = page.data.body;
  const [section, topic] = page.slugs;
  const showKeyConceptContents =
    section === "key-concepts" && !!topic && page.data.toc.length > 0;
  const showInstallationSupport =
    (section === "self-hosted" &&
      (topic === "installation" || topic === "storage-targets")) ||
    installationGuides.has(page.slugs.join("/"));

  const body = (
    <DocsBody>
      {showInstallationSupport && <InstallationSupport position="top" />}
      <MDXContent
        components={getMDXComponents({
          // this allows you to link to other pages with relative file paths
          a: createRelativeLink(source, page, MdxLink),
        })}
      />
      {showInstallationSupport && <InstallationSupport position="bottom" />}
    </DocsBody>
  );

  return (
    <DocsPage
      toc={page.data.toc}
      full={page.data.full}
      tableOfContent={{
        style: "clerk",
        enabled: showKeyConceptContents ? true : undefined,
        single: showKeyConceptContents,
      }}
      tableOfContentPopover={{
        style: "clerk",
        enabled: showKeyConceptContents ? false : undefined,
      }}
    >
      <div className="mb-4 flex w-full items-center justify-between gap-4">
        <DocsTitle className="min-w-0">{page.data.title}</DocsTitle>
        <CopyPageDropdown
          slug={params.slug ?? []}
          filePath={`${params.slug?.join("/") || "index"}.mdx`}
        />
      </div>
      <hr />
      {showKeyConceptContents ? (
        <div className="key-concept-layout flex-1">
          {body}
          <KeyConceptContents items={page.data.toc} />
        </div>
      ) : body}
      <Feedback onSendAction={onPageFeedbackAction} />
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  const params = await props.params;

  const page = source.getPage(params.slug);
  if (!page) notFound();

  const description = getPageDescription(
    page.data.title,
    page.data.description,
  );

  return {
    title: page.data.title,
    description,
    openGraph: {
      title: page.data.title,
      description,
    },
    twitter: {
      title: page.data.title,
      description,
    },
  };
}
