import { openapi, source } from "@/lib/source";
import {
  DocsPage,
  DocsBody,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page";
import { notFound } from "next/navigation";
import { createRelativeLink } from "fumadocs-ui/mdx";
import { getMDXComponents } from "@/mdx-components";
import { CopyPageDropdown } from "@/components/CopyPageDropdown";
import { Feedback } from "@/components/feedback/client";
import { onPageFeedbackAction } from "@/components/feedback/actions";
import { InstallationBreadcrumb } from "@/components/InstallationBreadcrumb";
import { InstallationSupport } from "@/components/InstallationSupport";
import { KeyConceptContents } from "@/components/KeyConceptContents";
import { MdxLink } from "@/components/MdxLink";
import { getPageDescription } from "@/lib/page-metadata";
import { OpenAPIPage } from "@/components/APIPage";
import { OfferingPills } from "@/components/OfferingBadges";

const installationGuides = new Set([
  "get-started",
  "editions/cloud",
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

  const pageContent = await page.data.load();
  const MDXContent = pageContent.body;
  const openapiPageProps = await openapi.preloadOpenAPIPage(page);
  const [section, topic] = page.slugs;
  const isInstallation = section === "self-hosted" && topic === "installation";
  const slugs = page.slugs.join("/");
  const toc = slugs === "self-hosted/installation/container-storage"
    ? pageContent.toc.filter(({ depth }) => depth === 2)
    : pageContent.toc;
  const showKeyConceptContents =
    section === "key-concepts" && !!topic && pageContent.toc.length > 0;
  const showInstallationSupport = isInstallation || installationGuides.has(slugs);
  const offerings = page.data.offerings;

  const body = (
    <DocsBody>
      <MDXContent
        components={getMDXComponents({
          // this allows you to link to other pages with relative file paths
          a: createRelativeLink(source, page, MdxLink),
          OpenAPIPage: (props) => (
            <OpenAPIPage {...props} {...openapiPageProps} />
          ),
        }, { preserveScreenshotQuality: section === "user-guide" })}
      />
      {showInstallationSupport && <InstallationSupport />}
    </DocsBody>
  );

  return (
    <DocsPage
      toc={toc}
      full={page.data.full}
      breadcrumb={isInstallation ? { enabled: false } : { includePage: page.slugs.length > 1 }}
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
      {isInstallation && <InstallationBreadcrumb slugs={page.slugs} title={page.data.title} />}
      <div className="mb-4 flex w-full flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
          <DocsTitle className="min-w-0 wrap-break-word">{page.data.title}</DocsTitle>
          {offerings?.length ? (
            <OfferingPills
              cloud={offerings.includes("cloud")}
              enterprise={offerings.includes("enterprise")}
              beta={offerings.includes("beta")}
            />
          ) : null}
        </div>
        <CopyPageDropdown
          slug={page.slugs}
          filePath={page.path}
        />
      </div>
      <hr />
      {showKeyConceptContents ? (
        <div className="key-concept-layout flex-1">
          {body}
          <KeyConceptContents items={pageContent.toc} />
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
