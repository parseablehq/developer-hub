import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import type { ReactNode } from 'react';
import { baseOptions } from '@/app/layout.config';
import { source } from '@/lib/source';
import SearchButton from '@/components/SearchButton';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <DocsLayout
      tree={source.getPageTree()}
      {...baseOptions}
      slots={{
        searchTrigger: {
          sm: SearchButton,
          full: SearchButton,
        },
      }}
    >
      {children}
    </DocsLayout>
  );
}
