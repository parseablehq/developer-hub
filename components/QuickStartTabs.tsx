'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Container, Terminal } from 'lucide-react';
import { Tabs } from 'fumadocs-ui/components/ui/tabs';
import { TabsList, TabsTrigger } from 'fumadocs-ui/components/tabs';

export function QuickStartTabs({ children }: { children: ReactNode }) {
  const [method, setMethod] = useState('binary');

  useEffect(() => {
    function syncMethod() {
      setMethod(window.location.hash === '#docker' ? 'docker' : 'binary');
    }

    syncMethod();
    window.addEventListener('hashchange', syncMethod);
    window.addEventListener('popstate', syncMethod);

    return () => {
      window.removeEventListener('hashchange', syncMethod);
      window.removeEventListener('popstate', syncMethod);
    };
  }, []);

  const trigger =
    'min-h-11 min-w-0 justify-center gap-2 rounded-lg border-0 px-2 py-2 text-center text-sm font-medium whitespace-normal transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary data-[state=active]:bg-fd-background data-[state=active]:text-fd-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-fd-border [&_svg]:size-4 [&_svg]:shrink-0 data-[state=active]:[&_svg]:text-fd-primary';

  return (
    <Tabs
      value={method}
      onValueChange={(value) => {
        setMethod(value);
        const url = new URL(window.location.href);
        url.hash = value === 'docker' ? 'docker' : 'curl';
        if (url.href !== window.location.href) window.history.pushState(null, '', url);
      }}
      className="mt-6 mb-0 overflow-visible rounded-none border-0 bg-transparent"
    >
      <TabsList
        aria-label="Installation method"
        className="grid w-full max-w-lg grid-cols-2 gap-1 overflow-visible rounded-xl border border-fd-border bg-fd-muted/60 p-1"
      >
        <TabsTrigger value="binary" className={trigger}>
          <Terminal aria-hidden="true" />
          Executable Binary
        </TabsTrigger>
        <TabsTrigger value="docker" className={trigger}>
          <Container aria-hidden="true" />
          Docker Image
        </TabsTrigger>
      </TabsList>
      {children}
    </Tabs>
  );
}
