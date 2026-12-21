import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import type { ComponentProps } from "react";

import { DocsTab, DocsTabs } from "@/components/docs-tabs";
import { Card } from "@/components/ui/card";

import { ActivityPillDemo } from "@/components/block-demos/activity-pill-demo";
import { FilmReelDemo } from "@/components/block-demos/film-reel-demo";
import { CardVortexDemo } from "@/components/block-demos/card-vortex-demo";
import { LetterWheelDemo } from "@/components/block-demos/letter-wheel-demo";
import { PageSliversDemo } from "@/components/block-demos/page-slivers-demo";
import { StretchRailDemo } from "@/components/block-demos/stretch-rail-demo";
import { DustMenuDemo } from "@/components/block-demos/dust-menu-demo";
import { ThreadIndexDemo } from "@/components/block-demos/thread-index-demo";
import { TidyPileDemo } from "@/components/block-demos/tidy-pile-demo";
import { TickDialDemo } from "@/components/block-demos/tick-dial-demo";
import { FlipRingDemo } from "@/components/block-demos/flip-ring-demo";
import { AsciiTerrainDemo } from "@/components/block-demos/ascii-terrain-demo";
import { AsciiMorphDemo } from "@/components/block-demos/ascii-morph-demo";
import { AsciiLensDemo } from "@/components/block-demos/ascii-lens-demo";
import { CommandPaletteDemo } from "@/components/block-demos/command-palette-demo";
import { AgentInstall, AgentRegistryConfiguration } from "@/components/agent-install";
import { SectionRailDemo, SpiralTextDemo } from "@/components/block-demos";
import { BlockSource, ComponentSource, Dependencies, Installation } from "@/components/block-docs";
import { MenuDemo } from "@/components/component-demos/menu-demo";
import { DropdownMenuDemo } from "@/components/component-demos/dropdown-menu-demo";
import { ContextMenuDemo } from "@/components/component-demos/context-menu-demo";
import { ConfirmButtonDemo } from "@/components/component-demos/confirm-button-demo";
import { CopyButtonDemo } from "@/components/component-demos/copy-button-demo";
import { LoadingButtonDemo } from "@/components/component-demos/loading-button-demo";
import { IconToggleDemo } from "@/components/component-demos/icon-toggle-demo";
import { SwitchDemo } from "@/components/component-demos/switch-demo";
import { CheckboxDemo } from "@/components/component-demos/checkbox-demo";
import { TabsDemo } from "@/components/component-demos/tabs-demo";
import { RadioGroupDemo } from "@/components/component-demos/radio-group-demo";
import { ChipGroupDemo } from "@/components/component-demos/chip-group-demo";
import { AccordionDemo } from "@/components/component-demos/accordion-demo";
import { LoaderDemo } from "@/components/component-demos/loader-demo";
import { DialogDemo } from "@/components/component-demos/dialog-demo";
import { AlertDialogDemo } from "@/components/component-demos/alert-dialog-demo";
import { SheetDemo } from "@/components/component-demos/sheet-demo";
import { ToastDemo } from "@/components/component-demos/toast-demo";
import { TooltipDemo } from "@/components/component-demos/tooltip-demo";
import { HoverCardDemo } from "@/components/component-demos/hover-card-demo";
import { PopoverDemo } from "@/components/component-demos/popover-demo";
import { SelectDemo } from "@/components/component-demos/select-demo";
import { AvatarGroupDemo } from "@/components/component-demos/avatar-group-demo";
import { LightboxDemo } from "@/components/component-demos/lightbox-demo";
import { BadgeDemo } from "@/components/component-demos/badge-demo";
import { RollingNumberDemo } from "@/components/component-demos/rolling-number-demo";
import { PaginationDemo } from "@/components/component-demos/pagination-demo";
import { KbdDemo } from "@/components/component-demos/kbd-demo";
import { SkeletonDemo } from "@/components/component-demos/skeleton-demo";
import { BreadcrumbDemo } from "@/components/component-demos/breadcrumb-demo";
import { SliderDemo } from "@/components/component-demos/slider-demo";
import { SegmentedControlDemo } from "@/components/component-demos/segmented-control-demo";
import { WheelPickerDemo } from "@/components/component-demos/wheel-picker-demo";
import { OtpInputDemo } from "@/components/component-demos/otp-input-demo";
import { ValidatedInputDemo } from "@/components/component-demos/validated-input-demo";
import { TagInputDemo } from "@/components/component-demos/tag-input-demo";
import { PasswordInputDemo } from "@/components/component-demos/password-input-demo";
import { SwipeRowDemo } from "@/components/component-demos/swipe-row-demo";
import { ParticleMenuDemo } from "@/components/block-demos/particle-menu-demo";
import { TextScrambleDemo } from "@/components/block-demos/text-scramble-demo";
import { TextBannerDemo } from "@/components/block-demos/text-banner-demo";
import { WindTextDemo } from "@/components/block-demos/wind-text-demo";
import { ShapeFlowDemo } from "@/components/block-demos/shape-flow-demo";
import { TaskStepsDemo } from "@/components/block-demos/task-steps-demo";

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    AgentInstall,
    AgentRegistryConfiguration,
    ActivityPillDemo,
    FilmReelDemo,
    AsciiTerrainDemo,
    AsciiMorphDemo,
    AsciiLensDemo,
    BlockSource,
    CardVortexDemo,
    LetterWheelDemo,
    PageSliversDemo,
    StretchRailDemo,
    DustMenuDemo,
    ThreadIndexDemo,
    TidyPileDemo,
    TickDialDemo,
    FlipRingDemo,
    CommandPaletteDemo,
    ComponentSource,
    Dependencies,
    MenuDemo,
    DropdownMenuDemo,
    ContextMenuDemo,
    ConfirmButtonDemo,
    CopyButtonDemo,
    LoadingButtonDemo,
    IconToggleDemo,
    SwitchDemo,
    CheckboxDemo,
    TabsDemo,
    RadioGroupDemo,
    ChipGroupDemo,
    AccordionDemo,
    LoaderDemo,
    DialogDemo,
    AlertDialogDemo,
    SheetDemo,
    ToastDemo,
    TooltipDemo,
    HoverCardDemo,
    PopoverDemo,
    SelectDemo,
    AvatarGroupDemo,
    LightboxDemo,
    BadgeDemo,
    RollingNumberDemo,
    PaginationDemo,
    KbdDemo,
    SkeletonDemo,
    BreadcrumbDemo,
    SliderDemo,
    SegmentedControlDemo,
    WheelPickerDemo,
    OtpInputDemo,
    ValidatedInputDemo,
    TagInputDemo,
    PasswordInputDemo,
    SwipeRowDemo,
    Installation,
    ParticleMenuDemo,
    SectionRailDemo,
    ShapeFlowDemo,
    SpiralTextDemo,
    TaskStepsDemo,
    TextScrambleDemo,
    TextBannerDemo,
    WindTextDemo,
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
