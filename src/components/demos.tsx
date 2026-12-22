import type { ComponentType } from "react";

import { ActivityPillDemo } from "@/components/block-demos/activity-pill-demo";
import { AsciiLensDemo } from "@/components/block-demos/ascii-lens-demo";
import { AsciiMorphDemo } from "@/components/block-demos/ascii-morph-demo";
import { AsciiTerrainDemo } from "@/components/block-demos/ascii-terrain-demo";
import { CardVortexDemo } from "@/components/block-demos/card-vortex-demo";
import { CommandPaletteDemo } from "@/components/block-demos/command-palette-demo";
import { DustMenuDemo } from "@/components/block-demos/dust-menu-demo";
import { FilmReelDemo } from "@/components/block-demos/film-reel-demo";
import { FlipRingDemo } from "@/components/block-demos/flip-ring-demo";
import { LetterWheelDemo } from "@/components/block-demos/letter-wheel-demo";
import { PageSliversDemo } from "@/components/block-demos/page-slivers-demo";
import { ParticleMenuDemo } from "@/components/block-demos/particle-menu-demo";
import { SectionRailDemo } from "@/components/block-demos/section-rail-demo";
import { ShapeFlowDemo } from "@/components/block-demos/shape-flow-demo";
import { SpiralTextDemo } from "@/components/block-demos/spiral-text-demo";
import { StretchRailDemo } from "@/components/block-demos/stretch-rail-demo";
import { TaskStepsDemo } from "@/components/block-demos/task-steps-demo";
import { TextBannerDemo } from "@/components/block-demos/text-banner-demo";
import { TextScrambleDemo } from "@/components/block-demos/text-scramble-demo";
import { ThreadIndexDemo } from "@/components/block-demos/thread-index-demo";
import { TickDialDemo } from "@/components/block-demos/tick-dial-demo";
import { TidyPileDemo } from "@/components/block-demos/tidy-pile-demo";
import { WindTextDemo } from "@/components/block-demos/wind-text-demo";
import { AccordionDemo } from "@/components/component-demos/accordion-demo";
import { AlertDialogDemo } from "@/components/component-demos/alert-dialog-demo";
import { AvatarGroupDemo } from "@/components/component-demos/avatar-group-demo";
import { BadgeDemo } from "@/components/component-demos/badge-demo";
import { BreadcrumbDemo } from "@/components/component-demos/breadcrumb-demo";
import { CheckboxDemo } from "@/components/component-demos/checkbox-demo";
import { ChipGroupDemo } from "@/components/component-demos/chip-group-demo";
import { ConfirmButtonDemo } from "@/components/component-demos/confirm-button-demo";
import { ContextMenuDemo } from "@/components/component-demos/context-menu-demo";
import { CopyButtonDemo } from "@/components/component-demos/copy-button-demo";
import { DialogDemo } from "@/components/component-demos/dialog-demo";
import { DropdownMenuDemo } from "@/components/component-demos/dropdown-menu-demo";
import { HoverCardDemo } from "@/components/component-demos/hover-card-demo";
import { IconToggleDemo } from "@/components/component-demos/icon-toggle-demo";
import { KbdDemo } from "@/components/component-demos/kbd-demo";
import { LightboxDemo } from "@/components/component-demos/lightbox-demo";
import { LoaderDemo } from "@/components/component-demos/loader-demo";
import { LoadingButtonDemo } from "@/components/component-demos/loading-button-demo";
import { MenuDemo } from "@/components/component-demos/menu-demo";
import { OtpInputDemo } from "@/components/component-demos/otp-input-demo";
import { PaginationDemo } from "@/components/component-demos/pagination-demo";
import { PasswordInputDemo } from "@/components/component-demos/password-input-demo";
import { PopoverDemo } from "@/components/component-demos/popover-demo";
import { RadioGroupDemo } from "@/components/component-demos/radio-group-demo";
import { RollingNumberDemo } from "@/components/component-demos/rolling-number-demo";
import { SegmentedControlDemo } from "@/components/component-demos/segmented-control-demo";
import { SelectDemo } from "@/components/component-demos/select-demo";
import { SheetDemo } from "@/components/component-demos/sheet-demo";
import { SkeletonDemo } from "@/components/component-demos/skeleton-demo";
import { SliderDemo } from "@/components/component-demos/slider-demo";
import { SwipeRowDemo } from "@/components/component-demos/swipe-row-demo";
import { SwitchDemo } from "@/components/component-demos/switch-demo";
import { TabsDemo } from "@/components/component-demos/tabs-demo";
import { TagInputDemo } from "@/components/component-demos/tag-input-demo";
import { ToastDemo } from "@/components/component-demos/toast-demo";
import { TooltipDemo } from "@/components/component-demos/tooltip-demo";
import { ValidatedInputDemo } from "@/components/component-demos/validated-input-demo";
import { WheelPickerDemo } from "@/components/component-demos/wheel-picker-demo";

/** The live demo of every registry item, for its docs page and the Showcase. */
export const demos: Record<string, ComponentType> = {
  "activity-pill": ActivityPillDemo,
  "ascii-lens": AsciiLensDemo,
  "ascii-morph": AsciiMorphDemo,
  "ascii-terrain": AsciiTerrainDemo,
  "card-vortex": CardVortexDemo,
  "command-palette": CommandPaletteDemo,
  "dust-menu": DustMenuDemo,
  "film-reel": FilmReelDemo,
  "flip-ring": FlipRingDemo,
  "letter-wheel": LetterWheelDemo,
  "page-slivers": PageSliversDemo,
  "particle-menu": ParticleMenuDemo,
  "section-rail": SectionRailDemo,
  "shape-flow": ShapeFlowDemo,
  "spiral-text": SpiralTextDemo,
  "stretch-rail": StretchRailDemo,
  "task-steps": TaskStepsDemo,
  "text-banner": TextBannerDemo,
  "text-scramble": TextScrambleDemo,
  "thread-index": ThreadIndexDemo,
  "tick-dial": TickDialDemo,
  "tidy-pile": TidyPileDemo,
  "wind-text": WindTextDemo,
  accordion: AccordionDemo,
  "alert-dialog": AlertDialogDemo,
  "avatar-group": AvatarGroupDemo,
  badge: BadgeDemo,
  breadcrumb: BreadcrumbDemo,
  checkbox: CheckboxDemo,
  "chip-group": ChipGroupDemo,
  "confirm-button": ConfirmButtonDemo,
  "context-menu": ContextMenuDemo,
  "copy-button": CopyButtonDemo,
  dialog: DialogDemo,
  "dropdown-menu": DropdownMenuDemo,
  "hover-card": HoverCardDemo,
  "icon-toggle": IconToggleDemo,
  kbd: KbdDemo,
  lightbox: LightboxDemo,
  loader: LoaderDemo,
  "loading-button": LoadingButtonDemo,
  menu: MenuDemo,
  "otp-input": OtpInputDemo,
  pagination: PaginationDemo,
  "password-input": PasswordInputDemo,
  popover: PopoverDemo,
  "radio-group": RadioGroupDemo,
  "rolling-number": RollingNumberDemo,
  "segmented-control": SegmentedControlDemo,
  select: SelectDemo,
  sheet: SheetDemo,
  skeleton: SkeletonDemo,
  slider: SliderDemo,
  "swipe-row": SwipeRowDemo,
  switch: SwitchDemo,
  tabs: TabsDemo,
  "tag-input": TagInputDemo,
  toast: ToastDemo,
  tooltip: TooltipDemo,
  "validated-input": ValidatedInputDemo,
  "wheel-picker": WheelPickerDemo,
};

export function Demo({ name }: { name: string }) {
  const Component = demos[name];
  if (!Component) throw new Error(`No demo for ${name}. Add it to src/components/demos.tsx.`);
  return <Component />;
}
