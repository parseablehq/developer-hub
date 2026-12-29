import { openapi, source } from "@/lib/source";
import {
  DocsPage,
  DocsBody,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page";
import { notFound, redirect } from "next/navigation";
import { createRelativeLink } from "fumadocs-ui/mdx";
import { getMDXComponents } from "@/mdx-components";
import { CopyPageDropdown } from "@/components/CopyPageDropdown";
import { Feedback } from "@/components/feedback/client";
import { onPageFeedbackAction } from "@/components/feedback/actions";
import { MdxLink } from "@/components/MdxLink";
import { getPageDescription } from "@/lib/page-metadata";
import { OpenAPIPage } from "@/components/APIPage";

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

  return (
    <DocsPage
      toc={pageContent.toc}
      full={page.data.full}
      tableOfContent={{
        style: "clerk",
      }}
      tableOfContentPopover={{
        style: "clerk",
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
      <DocsBody>
        <MDXContent
          components={getMDXComponents({
            // this allows you to link to other pages with relative file paths
            a: createRelativeLink(source, page, MdxLink),
            OpenAPIPage: (props) => (
              <OpenAPIPage {...props} {...openapiPageProps} />
            ),
          })}
        />
      </DocsBody>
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

  // Handle the root /docs path with homepage-specific metadata.
  if (!params.slug || params.slug.length === 0) {
    return {
      title: "Home",
      description:
        "Understand Parseable's data lake architecture and find the right guide for your task.",
    };
  }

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
