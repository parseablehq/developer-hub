import {
  defineConfig,
} from 'fumadocs-mdx/config';
import { remarkDirectiveAdmonition } from 'fumadocs-core/mdx-plugins';

export default defineConfig({
  mdxOptions: {
    remarkPlugins: [remarkDirectiveAdmonition],
    rehypePlugins: [],
  },
});
