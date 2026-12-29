import { defineDocs } from 'fumadocs-mdx/macro';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';
import { z } from 'zod';

const extendedPageSchema = pageSchema.extend({
  full: z.boolean().default(false),
  redirect_from: z.array(z.string()).optional(),
});

export const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    schema: extendedPageSchema,
    postprocess: {
      includeProcessedMarkdown: process.env.NODE_ENV === 'production',
    },
  },
  meta: {
    schema: metaSchema,
  },
});

export const releaseNotes = defineDocs({
  dir: 'content/release-notes',
  docs: {
    schema: pageSchema,
  },
  meta: {
    schema: metaSchema,
  },
});
