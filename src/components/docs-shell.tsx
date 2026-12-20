import type { ReactNode } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { DocsPageTransition } from "@/components/docs-page-transition";
import { DocsHeader } from "@/components/site-navigation";
import { HydrationMarker } from "@/components/hydration-marker";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export function DocsShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider className="docs-shell">
      <HydrationMarker />
      <AppSidebar />
      {/* No inset above the toolbar: it would slide up by that much as it sticks, away from the logo. */}
      <SidebarInset className="docs-main min-w-0 md:peer-data-[variant=inset]:mt-0">
        <DocsHeader />
        <DocsPageTransition>{children}</DocsPageTransition>
      </SidebarInset>
    </SidebarProvider>
  );
}
