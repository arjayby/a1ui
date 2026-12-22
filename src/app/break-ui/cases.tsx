"use client";

import { useState, type ReactNode } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { ActivityPill } from "@/registry/blocks/activity-pill";
import { FilmReel } from "@/registry/blocks/film-reel";
import { CardVortex } from "@/registry/blocks/card-vortex";
import { CommandPalette } from "@/registry/blocks/command-palette";
import { ParticleMenu } from "@/registry/blocks/particle-menu";
import { LetterWheel } from "@/registry/blocks/letter-wheel";
import { PageSlivers } from "@/registry/blocks/page-slivers";
import { SectionRail } from "@/registry/blocks/section-rail";
import { SpiralText } from "@/registry/blocks/spiral-text";
import { StretchRail } from "@/registry/blocks/stretch-rail";
import { DustMenu } from "@/registry/blocks/dust-menu";
import { ThreadIndex } from "@/registry/blocks/thread-index";
import { TidyPile } from "@/registry/blocks/tidy-pile";
import { TickDial } from "@/registry/blocks/tick-dial";
import { FlipRing } from "@/registry/blocks/flip-ring";
import { TaskSteps } from "@/registry/blocks/task-steps";
import { TextBanner } from "@/registry/blocks/text-banner";
import { TextScramble } from "@/registry/blocks/text-scramble";
import { WindText } from "@/registry/blocks/wind-text";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/registry/components/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/registry/components/alert-dialog";
import { Avatar, AvatarGroup } from "@/registry/components/avatar-group";
import { Badge } from "@/registry/components/badge";
import { Breadcrumb } from "@/registry/components/breadcrumb";
import { Checkbox } from "@/registry/components/checkbox";
import { ChipGroup, ChipGroupItem } from "@/registry/components/chip-group";
import { ConfirmButton } from "@/registry/components/confirm-button";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/registry/components/context-menu";
import { CopyButton } from "@/registry/components/copy-button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/components/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/components/dropdown-menu";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/registry/components/hover-card";
import { KbdGroup } from "@/registry/components/kbd";
import { Lightbox } from "@/registry/components/lightbox";
import { LoadingButton } from "@/registry/components/loading-button";
import { OtpInput } from "@/registry/components/otp-input";
import { Pagination } from "@/registry/components/pagination";
import { PasswordInput } from "@/registry/components/password-input";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/registry/components/popover";
import { RadioGroup, RadioGroupItem } from "@/registry/components/radio-group";
import { RollingNumber } from "@/registry/components/rolling-number";
import { SegmentedControl } from "@/registry/components/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/components/select";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/registry/components/sheet";
import { Slider } from "@/registry/components/slider";
import { SwipeRow, SwipeRowGroup } from "@/registry/components/swipe-row";
import { Switch } from "@/registry/components/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/components/tabs";
import { TagInput } from "@/registry/components/tag-input";
import { Toaster, ToastProvider, useToast } from "@/registry/components/toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/components/tooltip";
import { ValidatedInput } from "@/registry/components/validated-input";
import { WheelPicker } from "@/registry/components/wheel-picker";

import type { Fixture } from "./fixtures";

type CaseProps = { data: Fixture };
const noop = () => {};

function SelectCase({ data }: CaseProps) {
  return (
    <div className="space-y-3">
      <Select items={data.options} defaultValue={data.options[0]?.value}>
        <SelectTrigger aria-label="Trigger at its own width">
          <SelectValue placeholder={data.hint || "Choose"} />
        </SelectTrigger>
        <SelectContent>
          {data.options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select items={data.options}>
        <SelectTrigger aria-label="Placeholder">
          <SelectValue placeholder={data.hint} />
        </SelectTrigger>
        <SelectContent>
          {data.options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function TabsCase({ data }: CaseProps) {
  return (
    <div className="grid grid-cols-1 gap-6">
      {(["pill", "underline"] as const).map((variant) => (
        <Tabs key={variant} variant={variant} defaultValue={data.views[0]?.value}>
          <TabsList aria-label={variant}>
            {data.views.map((view) => (
              <TabsTrigger key={view.value} value={view.value}>
                {view.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {data.views.map((view) => (
            <TabsContent key={view.value} value={view.value}>
              <p className="text-sm">{data.people[0]?.email ?? view.label}</p>
            </TabsContent>
          ))}
        </Tabs>
      ))}
    </div>
  );
}

function SegmentedCase({ data }: CaseProps) {
  return (
    <div className="grid grid-cols-1 justify-items-start gap-3">
      {(["sm", "md", "lg"] as const).map((size) => (
        <SegmentedControl
          key={size}
          size={size}
          options={data.views}
          defaultValue={data.views[0]?.value}
          aria-label={`View ${size}`}
        />
      ))}
    </div>
  );
}

function TagCase({ data }: CaseProps) {
  return (
    <TagInput
      label={data.field.label}
      description={data.field.description}
      placeholder={data.hint}
      defaultValue={data.tags}
      max={Math.max(2, data.tags.length)}
    />
  );
}

function BreadcrumbCase({ data }: CaseProps) {
  const items = data.trail.map((label, index) => ({ key: `${index}`, label, href: `#${index}` }));
  return (
    <div className="grid grid-cols-1 gap-4">
      <Breadcrumb aria-label="Collapse to fit" items={items} collapseToFit />
      <Breadcrumb aria-label="Expanded" items={items} maxItems={3} defaultExpanded />
    </div>
  );
}

function ToastButtons({ data }: CaseProps) {
  const toast = useToast();
  return (
    <Button
      variant="outline"
      onClick={() =>
        data.toasts.forEach(({ type, title, body, action }) =>
          toast.add({
            type,
            title,
            description: body || undefined,
            timeout: 0,
            actionProps: action ? { children: action } : undefined,
          }),
        )
      }
    >
      Show toasts
    </Button>
  );
}

function ToastCase({ data }: CaseProps) {
  return (
    <ToastProvider>
      <ToastButtons data={data} />
      <Toaster />
    </ToastProvider>
  );
}

function DropdownCase({ data }: CaseProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>Open menu</DropdownMenuTrigger>
      <DropdownMenuContent>
        {data.menu.map((item, index) => (
          <DropdownMenuItem key={index}>{item.label}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ContextCase({ data }: CaseProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="grid h-20 w-full place-items-center border border-dashed text-sm">
        Right-click
      </ContextMenuTrigger>
      <ContextMenuContent aria-label="Row">
        {data.menu.map((item, index) => (
          <ContextMenuItem key={index}>
            {item.label}
            {item.shortcut && <ContextMenuShortcut>{item.shortcut}</ContextMenuShortcut>}
          </ContextMenuItem>
        ))}
        {data.menu[0] && (
          <>
            <ContextMenuCheckboxItem defaultChecked>{data.menu[0].label}</ContextMenuCheckboxItem>
            <ContextMenuSub>
              <ContextMenuSubTrigger>{data.menu[0].label}</ContextMenuSubTrigger>
              <ContextMenuSubContent>
                {data.menu.slice(0, 5).map((item, index) => (
                  <ContextMenuItem key={index}>{item.label}</ContextMenuItem>
                ))}
              </ContextMenuSubContent>
            </ContextMenuSub>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}

function AvatarCase({ data }: CaseProps) {
  const avatars = data.people.map((person, index) => (
    <Avatar key={index} name={person.name} src={person.src} />
  ));
  return (
    <div className="grid grid-cols-1 justify-items-start gap-4 pt-8">
      <AvatarGroup aria-label="Team" max={4}>
        {avatars}
      </AvatarGroup>
      <AvatarGroup aria-label="Team, no max" size="lg">
        {avatars.slice(0, 40)}
      </AvatarGroup>
    </div>
  );
}

function BadgeCase({ data }: CaseProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {data.badges.map((badge, index) => (
        <Badge key={index} variant="secondary" count={badge.count} max={badge.max} countLabel="unread">
          {badge.label}
        </Badge>
      ))}
      <span className="flex w-full items-center gap-2 text-sm">
        <span className="min-w-0 truncate">{data.people[0]?.name}</span>
        <Badge variant="outline">{data.badges[0]?.label}</Badge>
      </span>
    </div>
  );
}

function ChipCase({ data }: CaseProps) {
  return (
    <ChipGroup aria-label="Filters" defaultValue={data.tags.slice(0, 2)}>
      {data.tags.map((tag) => (
        <ChipGroupItem key={tag} value={tag}>
          {tag}
        </ChipGroupItem>
      ))}
    </ChipGroup>
  );
}

function PaginationCase({ data }: CaseProps) {
  const { count, current, previous, next } = data.pages;
  return <Pagination pageCount={count} defaultPage={current} previousLabel={previous} nextLabel={next} />;
}

function DialogCase({ data }: CaseProps) {
  const copy = data.dialog;
  return (
    <Dialog>
      <DialogTrigger>{copy.trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.body}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose>{copy.cancel}</DialogClose>
          <DialogClose variant="destructive">{copy.confirm}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AlertCase({ data }: CaseProps) {
  const copy = data.dialog;
  return (
    <AlertDialog>
      <AlertDialogTrigger>{copy.trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{copy.title}</AlertDialogTitle>
        <AlertDialogDescription>{copy.body}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>{copy.cancel}</AlertDialogCancel>
          <AlertDialogAction variant="destructive">{copy.confirm}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function SheetCase({ data }: CaseProps) {
  const copy = data.dialog;
  return (
    <div className="flex flex-wrap gap-2">
      {(["bottom", "right"] as const).map((side) => (
        <Sheet key={side} side={side}>
          <SheetTrigger>Open {side}</SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>{copy.title}</SheetTitle>
              <SheetDescription>{data.note}</SheetDescription>
            </SheetHeader>
            <SheetBody>
              {data.people.slice(0, 200).map((person, index) => (
                <p key={index} className="py-1 text-sm">
                  {person.name}
                </p>
              ))}
            </SheetBody>
            <SheetFooter>
              <SheetClose>{copy.cancel}</SheetClose>
              <SheetClose variant="destructive">{copy.confirm}</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ))}
    </div>
  );
}

function PopoverCase({ data }: CaseProps) {
  return (
    <div className="flex flex-col items-start gap-2">
      {[true, false].map((morph) => (
        <Popover key={String(morph)} morph={morph}>
          <PopoverTrigger>{data.button.idle}</PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>{data.people[0]?.email}</PopoverTitle>
            <PopoverDescription>{data.note}</PopoverDescription>
          </PopoverContent>
        </Popover>
      ))}
    </div>
  );
}

function HoverCardCase({ data }: CaseProps) {
  return (
    <p className="text-sm">
      Assigned to{" "}
      <HoverCard openDelay={0}>
        <HoverCardTrigger href="#">{data.people[0]?.email}</HoverCardTrigger>
        <HoverCardContent>
          <p className="font-medium">{data.people[0]?.name}</p>
          <p>{data.people[0]?.email}</p>
          <p>{data.people[0]?.role}</p>
          <p>{data.note}</p>
        </HoverCardContent>
      </HoverCard>
    </p>
  );
}

function TooltipCase({ data }: CaseProps) {
  return (
    <TooltipProvider delay={0}>
      <div className="flex gap-2">
        {[data.hint, data.dialog.title, data.people[0]?.name ?? ""].map((text, index) => (
          <Tooltip key={index}>
            <TooltipTrigger render={<Button variant="outline" size="sm" />}>{index + 1}</TooltipTrigger>
            <TooltipContent>{text}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}

function AccordionCase({ data }: CaseProps) {
  return (
    <Accordion multiple defaultValue={["0", "2", "3"]}>
      {data.faq.map((item, index) => (
        <AccordionItem key={index} value={`${index}`}>
          <AccordionTrigger>{item.title}</AccordionTrigger>
          <AccordionContent>
            <p>{item.body}</p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

function ValidatedCase({ data }: CaseProps) {
  const { label, description, placeholder, value, error } = data.field;
  return (
    <div className="grid grid-cols-1 gap-4">
      <ValidatedInput
        label={label}
        description={description}
        placeholder={placeholder}
        defaultValue={value}
        schema={z.email(error || undefined)}
      />
      <p className="text-sm">What follows the field</p>
    </div>
  );
}

function PasswordCase({ data }: CaseProps) {
  return (
    <PasswordInput
      label={data.field.label}
      description={data.field.description}
      defaultValue="correct horse battery staple"
      rules={data.rules.map((label, index) => ({ label, test: () => index % 2 === 0 }))}
    />
  );
}

function OtpCase({ data }: CaseProps) {
  const { label, length, value } = data.code;
  return <OtpInput label={label} length={length} mode="alphanumeric" defaultValue={value} />;
}

function NumberCase({ data }: CaseProps) {
  const [extra, setExtra] = useState(0);
  return (
    <div className="grid grid-cols-1 gap-2">
      <Button size="sm" variant="outline" className="w-fit" onClick={() => setExtra((now) => now + 1)}>
        Add 1
      </Button>
      {data.numbers.map(({ name, value, locale, format }) => (
        <p key={name} className="flex items-baseline justify-between gap-4 border-b text-2xl">
          <span className="text-muted-foreground text-sm">{name}</span>
          <RollingNumber value={value + extra} locale={locale} format={format} delta />
        </p>
      ))}
    </div>
  );
}

function WheelCase({ data }: CaseProps) {
  return <WheelPicker label="Choice" options={data.options} defaultValue={data.options[0]?.value} />;
}

function SwipeCase({ data }: CaseProps) {
  return (
    <SwipeRowGroup className="divide-y border">
      {data.rows.map((row, index) => {
        const actions = row.actions.map((label, position) => ({
          label,
          tone: position === row.actions.length - 1 ? ("destructive" as const) : ("neutral" as const),
          onAction: noop,
        }));
        return (
          <SwipeRow key={index} trailing={actions} defaultOpen={index === 0 ? "trailing" : null}>
            <div className="bg-card flex items-center gap-3 px-4 py-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{row.from}</span>
                <span className="text-muted-foreground block truncate">{row.subject}</span>
              </span>
              <span className="shrink-0 text-xs">{row.time}</span>
            </div>
          </SwipeRow>
        );
      })}
    </SwipeRowGroup>
  );
}

function LightboxCase({ data }: CaseProps) {
  return <Lightbox images={data.photos} />;
}

function ButtonsCase({ data }: CaseProps) {
  const { idle, busy, done, failed } = data.button;
  // An empty label falls back to the component's own, which is what a consumer with no copy gets.
  return (
    <div className="flex flex-wrap items-start gap-3">
      <ConfirmButton
        onConfirm={noop}
        label={idle || undefined}
        holdingLabel={busy || undefined}
        confirmedLabel={done || undefined}
      />
      <LoadingButton
        onClick={() => new Promise((resolve) => setTimeout(resolve, 60000))}
        label={idle || undefined}
        loadingLabel={busy || undefined}
        successLabel={done || undefined}
        errorLabel={failed || undefined}
      />
      <CopyButton value={data.hint} label={idle || undefined} copiedLabel={done || undefined} />
    </div>
  );
}

function ControlsCase({ data }: CaseProps) {
  const { label, description } = data.field;
  return (
    <div className="grid grid-cols-1 gap-4">
      <Checkbox label={label} description={description} defaultChecked />
      <Switch label={description || label} />
      <RadioGroup aria-label="Plan" variant="card" defaultValue="0">
        {data.faq.slice(0, 4).map((item, index) => (
          <RadioGroupItem key={index} value={`${index}`} label={item.title} description={item.body} />
        ))}
      </RadioGroup>
      <Slider
        label={label}
        min={0}
        max={12345678}
        defaultValue={9876543}
        formatValue={(value) => `${value.toLocaleString("en-US")} unread messages`}
      />
      <KbdGroup keys={["Ctrl", "Shift", "Alt", "PageDown"]} />
    </div>
  );
}

function PaletteCase({ data }: CaseProps) {
  return (
    <CommandPalette
      shortcut={false}
      items={data.commands.map((command, index) => ({
        ...command,
        id: `${index}`,
        children: index === 0 ? [{ id: "nested", label: "Rename" }] : undefined,
      }))}
    />
  );
}

function StepsCase({ data }: CaseProps) {
  return <TaskSteps steps={data.steps} />;
}

function PillCase({ data }: CaseProps) {
  return (
    <div className="relative h-72 overflow-hidden border border-dashed">
      <ActivityPill
        contained
        activity={data.activity}
        onCancel={noop}
        onView={noop}
        labels={{ cancel: data.dialog.cancel }}
      />
    </div>
  );
}

function ParticleCase({ data }: CaseProps) {
  return <ParticleMenu items={data.marks.map((mark, index) => ({ ...mark, id: `${index}`, href: "#" }))} />;
}

function VortexCase({ data }: CaseProps) {
  return (
    <div
      data-card-vortex-boundary=""
      className="grid h-[36rem] place-items-center overflow-hidden border border-dashed"
    >
      <CardVortex items={data.cards.map((title, index) => ({ id: `${index}`, title, href: "#" }))}>
        <Button variant="outline">Projects</Button>
      </CardVortex>
    </div>
  );
}

function RailCase({ data }: CaseProps) {
  return (
    <div className="flex gap-6">
      <SectionRail sections={data.sections.map((label, index) => ({ id: `rail-${index}`, label }))} />
      <p className="min-w-0 text-sm break-words">{data.note}</p>
    </div>
  );
}

function SliversCase({ data }: CaseProps) {
  return (
    <PageSlivers
      items={data.sections.map((title, index) => ({
        id: `${index}`,
        title,
        href: "#slivers",
        page: <span className="text-7xl">{title}</span>,
      }))}
      className="border"
    />
  );
}

function LetterCase({ data }: CaseProps) {
  return (
    <LetterWheel
      items={data.sections.map((label, index) => ({
        id: `wheel-${index}`,
        label: [...label].slice(0, 2).join(""),
        name: label,
      }))}
    >
      {({ name }) => <span className="line-clamp-3 text-sm break-words">{name}</span>}
    </LetterWheel>
  );
}

function StretchCase({ data }: CaseProps) {
  return (
    <div className="flex justify-between gap-6">
      <p className="min-w-0 text-sm break-words">{data.note}</p>
      <StretchRail
        sections={data.sections.map((label, index) => ({ id: `stretch-${index}`, label }))}
        className="shrink-0"
      />
    </div>
  );
}

function DustMenuCase({ data }: CaseProps) {
  return (
    <DustMenu
      items={data.sections.map((label, index) => ({
        id: `${index}`,
        label,
        href: "#dust",
        current: index === 1,
      }))}
      className="text-4xl"
    />
  );
}

function ThreadIndexCase({ data }: CaseProps) {
  const from = data.sections.map((label, index) => ({ id: `${index}`, label, href: "#thread" }));
  const to = data.sections.map((label, index) => ({ id: `${index}`, label })).reverse();
  return (
    <ThreadIndex
      from={from}
      to={to}
      threads={from.flatMap(({ id }, index) => [
        [id, id] as const,
        [id, `${(index * 3 + 1) % Math.max(1, to.length)}`] as const,
      ])}
    />
  );
}

function TidyPileCase({ data }: CaseProps) {
  return (
    <TidyPile
      items={data.sections.map((title, index) => ({ id: `${index}`, title, href: "#pile" }))}
      className="border"
    />
  );
}

function TickDialCase({ data }: CaseProps) {
  return (
    <TickDial
      items={data.sections.map((title, index) => ({
        id: `${index}`,
        title,
        meta: data.phrases[index % Math.max(1, data.phrases.length)],
        href: "#dial",
        image: <span className="bg-foreground/10 block" />,
      }))}
      className="border"
    />
  );
}

function FlipRingCase({ data }: CaseProps) {
  return (
    <FlipRing
      items={data.sections.map((title, index) => ({ id: `${index}`, title, href: "#ring" }))}
      className="border"
    />
  );
}

function BannerCase({ data }: CaseProps) {
  return <TextBanner items={data.phrases} />;
}

function ScrambleCase({ data }: CaseProps) {
  return <TextScramble text={data.headline} className="text-xl" />;
}

function WindCase({ data }: CaseProps) {
  return <WindText text={data.headline} className="text-5xl font-semibold" />;
}

function SpiralCase({ data }: CaseProps) {
  return <SpiralText text={data.spiral} rotating={false} />;
}

function ReelCase({ data }: CaseProps) {
  return <FilmReel items={data.reel.map((title, index) => ({ id: `${index}`, title, href: "#reel" }))} />;
}

export const cases: {
  id: string;
  title: string;
  /** The registry items the case renders, when that is not the one named by `id`. */
  items?: string[];
  render: (props: CaseProps) => ReactNode;
}[] = [
  { id: "select", title: "Select", render: SelectCase },
  { id: "tabs", title: "Tabs", render: TabsCase },
  { id: "segmented-control", title: "Segmented Control", render: SegmentedCase },
  { id: "tag-input", title: "Tag Input", render: TagCase },
  { id: "breadcrumb", title: "Breadcrumb", render: BreadcrumbCase },
  { id: "toast", title: "Toast", render: ToastCase },
  { id: "dropdown-menu", title: "Dropdown Menu", render: DropdownCase },
  { id: "context-menu", title: "Context Menu", render: ContextCase },
  { id: "avatar-group", title: "Avatar Group", render: AvatarCase },
  { id: "badge", title: "Badge", render: BadgeCase },
  { id: "chip-group", title: "Chip Group", render: ChipCase },
  { id: "pagination", title: "Pagination", render: PaginationCase },
  { id: "dialog", title: "Dialog", render: DialogCase },
  { id: "alert-dialog", title: "Alert Dialog", render: AlertCase },
  { id: "sheet", title: "Sheet", render: SheetCase },
  { id: "popover", title: "Popover", render: PopoverCase },
  { id: "hover-card", title: "Hover Card", render: HoverCardCase },
  { id: "tooltip", title: "Tooltip", render: TooltipCase },
  { id: "accordion", title: "Accordion", render: AccordionCase },
  { id: "validated-input", title: "Validated Input", render: ValidatedCase },
  { id: "password-input", title: "Password Input", render: PasswordCase },
  { id: "otp-input", title: "OTP Input", render: OtpCase },
  { id: "rolling-number", title: "Rolling Number", render: NumberCase },
  { id: "wheel-picker", title: "Wheel Picker", render: WheelCase },
  { id: "swipe-row", title: "Swipe Row", render: SwipeCase },
  { id: "lightbox", title: "Lightbox", render: LightboxCase },
  {
    id: "buttons",
    title: "Confirm, Loading and Copy Buttons",
    items: ["confirm-button", "loading-button", "copy-button"],
    render: ButtonsCase,
  },
  {
    id: "controls",
    title: "Checkbox, Switch, Radio Group, Slider, Kbd",
    items: ["checkbox", "switch", "radio-group", "slider", "kbd"],
    render: ControlsCase,
  },
  { id: "command-palette", title: "Command Palette", render: PaletteCase },
  { id: "task-steps", title: "Task Steps", render: StepsCase },
  { id: "activity-pill", title: "Activity Pill", render: PillCase },
  { id: "particle-menu", title: "Particle Menu", render: ParticleCase },
  { id: "card-vortex", title: "Card Vortex", render: VortexCase },
  { id: "section-rail", title: "Section Rail", render: RailCase },
  { id: "page-slivers", title: "Page Slivers", render: SliversCase },
  { id: "letter-wheel", title: "Letter Wheel", render: LetterCase },
  { id: "tick-dial", title: "Tick Dial", render: TickDialCase },
  { id: "tidy-pile", title: "Tidy Pile", render: TidyPileCase },
  { id: "flip-ring", title: "Flip Ring", render: FlipRingCase },
  { id: "thread-index", title: "Thread Index", render: ThreadIndexCase },
  { id: "dust-menu", title: "Dust Menu", render: DustMenuCase },
  { id: "stretch-rail", title: "Stretch Rail", render: StretchCase },
  { id: "text-banner", title: "Text Banner", render: BannerCase },
  { id: "text-scramble", title: "Text Scramble", render: ScrambleCase },
  { id: "spiral-text", title: "Spiral Text", render: SpiralCase },
  { id: "wind-text", title: "Wind Text", render: WindCase },
  { id: "film-reel", title: "Film Reel", render: ReelCase },
];
