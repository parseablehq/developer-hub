'use client';

import { createOpenAPIPage } from 'fumadocs-openapi/ui';

export const OpenAPIPage = createOpenAPIPage({
  content: {
    renderPageLayout: ({ operations, webhooks }) => (
      <div className="@container flex flex-col gap-24 text-base leading-7">
        {operations?.map(({ children }) => children)}
        {webhooks?.map(({ children }) => children)}
      </div>
    ),
  },
});
