import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import type { ComponentProps } from "react";

import { Demo } from "@/components/demos";
import { DocsTab, DocsTabs } from "@/components/docs-tabs";
import { Card } from "@/components/ui/card";

import { AgentInstall, AgentRegistryConfiguration } from "@/components/agent-install";
import { Dependencies, Installation, Source } from "@/components/block-docs";

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    AgentInstall,
    AgentRegistryConfiguration,
    Demo,
    Dependencies,
    Installation,
    Source,
    Tab: DocsTab,
    Tabs: DocsTabs,
    table: (props: ComponentProps<"table">) => (
      <Card className="docs-table" role="region" aria-label="Reference table" tabIndex={0}>
        <table {...props} />
      </Card>
    ),
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
