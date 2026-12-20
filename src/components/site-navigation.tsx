"use client";

import { useSearchContext } from "fumadocs-ui/contexts/search";
import { useTheme } from "fumadocs-ui/provider/base";
import { GithubLogoIcon, MagnifyingGlassIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Switch } from "@/registry/components/switch";
import registry from "../../registry.json";

export function GitHubLink() {
  return (
    <a
      href="https://github.com/arjayby/a1ui"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="View a1ui on GitHub (opens in a new tab)"
      title="View on GitHub"
      className="ui-button hidden sm:inline-flex"
      data-variant="ghost"
      data-size="icon"
    >
      <GithubLogoIcon aria-hidden="true" className="size-4" weight="fill" />
    </a>
  );
}

const subscribeNever = () => () => {};
const themeIcons = {
  checked: <MoonIcon weight="fill" />,
  unchecked: <SunIcon weight="fill" />,
};

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  // The theme is only known on the client. Render the unchecked sun while hydrating so the markup
  // matches the server, then jump to the real state and only animate later changes.
  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const [animated, setAnimated] = useState(false);
  useEffect(() => {
    if (!hydrated) return;
    const frame = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(frame);
  }, [hydrated]);

  return (
    <Switch
      aria-label="Dark theme"
      checked={hydrated && resolvedTheme === "dark"}
      onCheckedChange={(dark) => setTheme(dark ? "dark" : "light")}
      thumbIcons={themeIcons}
      duration={animated ? 0.3 : 0}
    />
  );
}

function SearchButton() {
  const { setOpenSearch } = useSearchContext();
  const { setOpenMobile } = useSidebar();

  return (
    <Button
      variant="secondary"
      aria-label="Search documentation"
      className="docs-search"
      onClick={() => {
        setOpenMobile(false);
        setOpenSearch(true);
      }}
    >
      <span className="flex items-center gap-2">
        <MagnifyingGlassIcon aria-hidden="true" className="size-4" />
        <span className="hidden sm:inline">Search</span>
      </span>
      <kbd className="hidden text-xs sm:inline">⌘ K</kbd>
    </Button>
  );
}

const pageTitles: Record<string, string> = {
  "/agents": "Install with an agent",
  "/components": "Components",
  "/navigation": "Navigation",
};

export function DocsHeader() {
  const pathname = usePathname();
  const item = registry.items.find(
    ({ name, type }) => pathname === `/${type === "registry:block" ? "blocks" : "components"}/${name}`,
  );
  const group = item?.type === "registry:component" ? "Components" : "Blocks";
  const title = item?.title ?? pageTitles[pathname] ?? "Blocks";

  return (
    <header className="docs-header">
      <SidebarTrigger className="shrink-0 md:hidden" />
      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList className="flex-nowrap gap-1.5 text-[13px]">
          {/* Between md and lg the sidebar leaves room for the page's own name only: on a tablet, or a
              phone in landscape, its parents pushed it under the search button. */}
          <BreadcrumbItem className="hidden lg:inline-flex">
            <BreadcrumbLink render={<Link href="/" />}>Documentation</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden lg:block" />
          {item ? (
            <>
              <BreadcrumbItem className="hidden sm:inline-flex md:max-lg:hidden">
                <BreadcrumbLink render={<Link href={group === "Components" ? "/components" : "/blocks"} />}>
                  {group}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:block md:max-lg:hidden" />
            </>
          ) : null}
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate">{title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="flex shrink-0 items-center gap-1">
        <SearchButton />
        <GitHubLink />
        <ThemeSwitch />
      </div>
    </header>
  );
}
