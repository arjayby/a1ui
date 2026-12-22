"use client";

import { ArrowFatUpIcon, ArrowUDownLeftIcon, CheckIcon, CommandIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { z } from "zod";

import { FilmReel, type FilmReelItem } from "@/registry/blocks/film-reel";
import { AsciiLens, type AsciiLensHandle } from "@/registry/blocks/ascii-lens";
import { AsciiMorph, type AsciiMorphShape } from "@/registry/blocks/ascii-morph";
import { AsciiTerrain, type AsciiTerrainHandle } from "@/registry/blocks/ascii-terrain";
import { ParticleMenu, type ParticleMenuItem } from "@/registry/blocks/particle-menu";
import { ShapeFlow } from "@/registry/blocks/shape-flow";
import { SpiralText, type SpiralTextHandle } from "@/registry/blocks/spiral-text";
import { TextBanner } from "@/registry/blocks/text-banner";
import { TextScramble } from "@/registry/blocks/text-scramble";
import { WindText } from "@/registry/blocks/wind-text";
import { Checkbox } from "@/registry/components/checkbox";
import { ChipGroup, ChipGroupItem } from "@/registry/components/chip-group";
import { Kbd, KbdGroup } from "@/registry/components/kbd";
import { Loader } from "@/registry/components/loader";
import { RadioGroup, RadioGroupItem } from "@/registry/components/radio-group";
import { RollingNumber } from "@/registry/components/rolling-number";
import { Switch } from "@/registry/components/switch";
import { ValidatedInput } from "@/registry/components/validated-input";

/** Counts up once every `interval` milliseconds while the preview is mounted. */
function useTick(interval: number) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return tick;
}

/** Shrinks a preview that is laid out larger than the card's picture area. */
function Fit({ zoom, children }: { zoom: number; children: ReactNode }) {
  return (
    <span className="flex w-full items-center justify-center" style={{ zoom }}>
      {children}
    </span>
  );
}

const thumbIcons = { checked: <CheckIcon weight="bold" />, unchecked: <XIcon weight="bold" /> };

function SwitchPreview() {
  const tick = useTick(1200);
  return <Switch aria-label="Wi-Fi" thumbIcons={thumbIcons} checked={tick % 2 === 0} />;
}

function CheckboxPreview() {
  const tick = useTick(1300);
  return <Checkbox label="Ship it" strikethrough checked={tick % 2 === 1} />;
}

const plans = ["Hobby", "Pro"];

function RadioGroupPreview() {
  const tick = useTick(1100);
  return (
    <Fit zoom={0.8}>
      <RadioGroup aria-label="Plan" value={plans[tick % plans.length]}>
        {plans.map((plan) => (
          <RadioGroupItem key={plan} value={plan} label={plan} />
        ))}
      </RadioGroup>
    </Fit>
  );
}

const topics = ["Design", "Code"];
const chipSteps = [[], ["Design"], ["Design", "Code"], ["Code"]];

function ChipGroupPreview() {
  const tick = useTick(900);
  return (
    <Fit zoom={0.7}>
      <ChipGroup
        aria-label="Topics"
        value={chipSteps[tick % chipSteps.length]}
        // One row: with both chips checked a phone's card is too narrow, and the second one dropped below.
        className="flex-nowrap! justify-center"
      >
        {topics.map((topic) => (
          <ChipGroupItem key={topic} value={topic}>
            {topic}
          </ChipGroupItem>
        ))}
      </ChipGroup>
    </Fit>
  );
}

function LoaderPreview() {
  return (
    <span className="flex items-center gap-5">
      <Loader variant="morph" size={22} label="" />
      <Loader variant="infinity" size={22} label="" />
      <Loader variant="tiles" size={22} label="" />
    </span>
  );
}

const amounts = [1284, 1312, 1297, 1405, 1388];

function RollingNumberPreview() {
  const tick = useTick(1300);
  return (
    <RollingNumber
      value={amounts[tick % amounts.length]}
      locale="en-US"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      announce={false}
      className="text-xl font-semibold tabular-nums"
    />
  );
}

// Drawn, not typed: ⌘, ⇧ and ↩ come from a fallback font, and finding it froze the first opening.
const combo = [CommandIcon, ArrowFatUpIcon, ArrowUDownLeftIcon];

function KbdPreview() {
  // The keys go down one at a time; with all three held the group lights up, then they let go.
  const tick = useTick(450);
  const held = tick % (combo.length + 4);
  return (
    <KbdGroup>
      {combo.map((Icon, index) => (
        <Kbd key={index} pressed={index < held && held <= combo.length + 1}>
          <Icon size={12} />
        </Kbd>
      ))}
    </KbdGroup>
  );
}

const emailSchema = z.string().trim().min(1, "Enter your email.").pipe(z.email("Enter a valid email."));

const typedEmail = "arjayby@mail";
/** Beats the error stays up, and the field stays empty, before the next round of typing. */
const ERROR_BEATS = 12;
const EMPTY_BEATS = 3;

function ValidatedInputPreview() {
  const ref = useRef<HTMLSpanElement>(null);
  // One beat per typed character; after the last one the field is checked and its error shows.
  const tick = useTick(140);
  const length = typedEmail.length + ERROR_BEATS + EMPTY_BEATS;
  const round = Math.floor(tick / length);
  const beat = (tick % length) - EMPTY_BEATS;
  const typed = typedEmail.slice(0, Math.max(0, beat));
  const done = beat === typedEmail.length;

  // Checking the field fires its invalid event, which shows the error and shakes the input.
  useEffect(() => {
    if (done) ref.current?.querySelector("input")?.checkValidity();
  }, [done]);

  return (
    <Fit zoom={0.72}>
      <span ref={ref} className="block w-full">
        {/* A fresh field each round, so the error from the last round is gone while typing. */}
        <ValidatedInput key={round} label="Email" type="email" value={typed} schema={emailSchema} />
      </span>
    </Fit>
  );
}

/** Small, self-running versions of each demo, shown inside the landing page's Card Vortex cards. */
export const basicsPreviews: Record<string, () => ReactNode> = {
  switch: SwitchPreview,
  checkbox: CheckboxPreview,
  "radio-group": RadioGroupPreview,
  "chip-group": ChipGroupPreview,
  loader: LoaderPreview,
  "rolling-number": RollingNumberPreview,
  kbd: KbdPreview,
  "validated-input": ValidatedInputPreview,
};

// Blocks, kept small so each fits its card and eight of them stay smooth while the ring moves.

function TextBannerPreview() {
  return <TextBanner items={["a1ui", "Blocks"]} speed={30} className="landing-preview-banner w-full" />;
}

// Ink patterns instead of pictures, so the reel matches the drawn cards around it.
const reelInks = ["dots", "tint", "stripes", "shade", "diagonal", "lines"];
const reelItems: FilmReelItem[] = reelInks.map((ink) => ({
  id: ink,
  title: "",
  image: <i data-ink={ink} />,
}));

function FilmReelPreview() {
  const ref = useRef<HTMLSpanElement>(null);
  // The reel has no autoplay, so the preview presses its next button on a beat. A press with a
  // click count glides the strip along; without one the reel takes it for the keyboard and jumps.
  useEffect(() => {
    const timer = setInterval(() => {
      const next = ref.current?.querySelector("button[aria-label='Next frame']");
      next?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    }, 1200);
    return () => clearInterval(timer);
  }, []);
  return (
    // The press bubbles up to the card, which is a link, so it must not follow it.
    <span ref={ref} className="landing-preview-reel" onClick={(event) => event.preventDefault()}>
      <FilmReel items={reelItems} initialIndex={1} ariaLabel="" />
    </span>
  );
}

// Where each click lands on the ground, from -1 to 1 across and from back to front.
const terrainClicks = [
  [-0.35, 0.1],
  [0.4, -0.2],
  [0, 0.45],
  [-0.5, -0.4],
  [0.45, 0.35],
];

function AsciiTerrainPreview() {
  const ref = useRef<AsciiTerrainHandle>(null);
  // Clicks only: each sends a ripple, and no hill follows a pointer between them.
  const tick = useTick(1500);
  useEffect(() => {
    const [x, z] = terrainClicks[tick % terrainClicks.length];
    ref.current?.ripple(x, z);
  }, [tick]);
  return <AsciiTerrain ref={ref} interactive={false} cellSize={7} className="landing-preview-fill" />;
}

const words = ["HELLO", "BLOCKS", "A1UI"];

function TextScramblePreview() {
  const tick = useTick(2000);
  return <TextScramble text={words[tick % words.length]} duration={700} className="font-mono text-sm" />;
}

function SpiralTextPreview() {
  // The block spins its coils from JavaScript, on the same thread that flies the cards. Here the
  // coils hold still and a CSS animation turns them on the compositor instead.
  const ref = useRef<SpiralTextHandle>(null);
  // A click every few beats: the press tightens the rings and letting go sends the ripple out.
  const tick = useTick(450);
  const beat = tick % 6;
  useEffect(() => {
    if (beat === 1) ref.current?.press();
    if (beat === 2) ref.current?.release();
  }, [beat]);
  return (
    <SpiralText
      ref={ref}
      text="A1UI · "
      density={0.65}
      rippleDuration={1200}
      rotating={false}
      className="landing-preview-spiral"
    />
  );
}

// The path a pointer takes over the image, as fractions of its width and height. Null lifts it away.
const lensPath: ([number, number] | null)[] = [
  [0.28, 0.4],
  [0.5, 0.58],
  [0.74, 0.42],
  [0.6, 0.68],
  [0.36, 0.62],
  null,
];

function AsciiLensPreview() {
  const ref = useRef<AsciiLensHandle>(null);
  // The lens glides to each point on its own spring, as it does when a pointer carries it.
  const tick = useTick(800);
  useEffect(() => {
    const point = lensPath[tick % lensPath.length];
    if (point) ref.current?.show(...point);
    else ref.current?.hide();
  }, [tick]);
  return (
    <AsciiLens
      ref={ref}
      src="/images/landscapes/mount-starr-king-small.webp"
      alt=""
      cellSize={6}
      radius={32}
      interactive={false}
      className="landing-preview-fill"
    />
  );
}

// The landing card already morphs the monogram and the logo, so this shows the other two shapes.
const morphShapes: AsciiMorphShape[] = ["globe", "flower"];

function AsciiMorphPreview() {
  // Left interactive, because the block's static mode swaps shapes without the morph.
  const tick = useTick(2200);
  return (
    <AsciiMorph
      shape={morphShapes[tick % morphShapes.length]}
      duration={1100}
      className="landing-preview-morph"
    />
  );
}

function WindTextPreview() {
  // The gusts keep the threads moving, so nothing has to drive it. Set large and shrunk, because
  // the block falls back to solid type at the card's own text size.
  return (
    <Fit zoom={0.5}>
      <WindText text="Gust" direction={-12} interactive={false} className="landing-preview-wind" />
    </Fit>
  );
}

const flowText =
  "A page is a conversation between what is said and what is left open. Give the words a little room and they find their own rhythm. A line bends, a sentence takes the long way around, and the duck drifts on. The words gather on either side, then close behind it.";

// The keys pressed on each beat. A few presses in a row run together into one glide: out to the
// right, all the way across to the left, then home. One press a beat would move it in short hops.
const flowBeats = [
  { key: "ArrowRight", presses: 3 },
  { key: "ArrowLeft", presses: 6 },
  { key: "Home", presses: 1 },
];

function ShapeFlowPreview() {
  const ref = useRef<HTMLSpanElement>(null);
  // Only a drag or the arrow keys move the duck, so the preview presses the keys.
  useEffect(() => {
    let beat = 0;
    const timer = setInterval(() => {
      const duck = ref.current?.querySelector("[data-slot='shape-flow-handle']");
      const { key, presses } = flowBeats[beat++ % flowBeats.length];
      for (let press = 0; press < presses; press++) {
        duck?.dispatchEvent(
          new KeyboardEvent("keydown", { key, shiftKey: true, bubbles: true, cancelable: true }),
        );
      }
    }, 1500);
    return () => clearInterval(timer);
  }, []);
  return (
    // The ring around the card has arrow keys of its own, so these presses stop here.
    <span ref={ref} className="landing-preview-flow" onKeyDown={(event) => event.stopPropagation()}>
      <ShapeFlow text={flowText} height={144} radius={40} gap={2} fontSize={13} lineHeight={18} />
    </span>
  );
}

const particleItems: ParticleMenuItem[] = [
  { id: "grace", label: "Grace", shape: "grace" },
  { id: "runes", label: "Runes", shape: "runes" },
];

/** How long a pointer takes to cross one symbol, and how often it sets off across the next. */
const SWEEP = 700;
const SWEEP_EVERY = 1900;

function ParticleMenuPreview() {
  const ref = useRef<HTMLSpanElement>(null);
  // The grains follow pointer events on each item, so the preview sends its own: a pointer that
  // crosses one symbol, leaves, then crosses the next. They don't bubble, so the card and the
  // ring around it never see them.
  useEffect(() => {
    let turn = 0;
    let frame = 0;
    const sweep = () => {
      const controls = ref.current?.querySelectorAll<HTMLElement>("a, button");
      const control = controls?.[turn++ % (controls.length || 1)];
      const bounds = control?.querySelector("svg")?.getBoundingClientRect();
      if (!control || !bounds?.width) return;
      // Alternate direction, on a slight diagonal so the grains part to both sides.
      const forward = turn % 2 === 1;
      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / SWEEP);
        const across = forward ? progress : 1 - progress;
        control.dispatchEvent(
          new PointerEvent(progress < 1 ? "pointermove" : "pointerleave", {
            clientX: bounds.left + bounds.width * (0.1 + across * 0.8),
            clientY: bounds.top + bounds.height * (0.35 + progress * 0.3),
            pointerType: "mouse",
          }),
        );
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(step);
    };
    const first = setTimeout(sweep, 250);
    const timer = setInterval(sweep, SWEEP_EVERY);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <span ref={ref} className="landing-preview-particles">
      <ParticleMenu items={particleItems} ariaLabel="" />
    </span>
  );
}

/**
 * In ring order, with the ASCII pieces spread between the text effects. The bottom card covers the
 * edge of the one before it, so that place goes to Text Scramble, whose word is short.
 */
export const extrasPreviews: Record<string, () => ReactNode> = {
  "ascii-lens": AsciiLensPreview,
  "text-banner": TextBannerPreview,
  "ascii-morph": AsciiMorphPreview,
  "spiral-text": SpiralTextPreview,
  "ascii-terrain": AsciiTerrainPreview,
  "text-scramble": TextScramblePreview,
  "shape-flow": ShapeFlowPreview,
  "wind-text": WindTextPreview,
};

// Showcase: the pieces the site leads with.

function CardVortexPreview() {
  // Drawn, not live: the block's cards are links, and a link can't hold another link.
  // It closes for one beat in four, onto the trigger in the middle, so the card is never empty.
  const tick = useTick(700);
  return (
    <span className="landing-preview-vortex" data-open={tick % 4 < 3 ? "" : undefined}>
      {Array.from({ length: 6 }, (_, index) => (
        <i key={index} style={{ "--turn": `${index * 60}deg` } as CSSProperties} />
      ))}
      <b />
    </span>
  );
}

const RAIL_TICKS = 5;

function SectionRailPreview() {
  // Drawn for the same reason: the rail is a list of links. The marked tick moves down the page.
  const tick = useTick(800);
  return (
    <span className="landing-preview-rail">
      {Array.from({ length: RAIL_TICKS }, (_, index) => (
        <i key={index} data-active={tick % RAIL_TICKS === index ? "" : undefined} />
      ))}
    </span>
  );
}

const SLIVERS = 5;

function PageSliversPreview() {
  // Drawn as well. The wide sliver moves along the row and back, as if a pointer crossed it.
  const tick = useTick(800);
  const wide = SLIVERS - 1 - Math.abs((tick % ((SLIVERS - 1) * 2)) - (SLIVERS - 1));
  return (
    <span className="landing-preview-slivers">
      {Array.from({ length: SLIVERS }, (_, index) => (
        <i key={index} data-active={wide === index ? "" : undefined} />
      ))}
    </span>
  );
}

const wheelLetters = ["A", "B", "C", "D", "E", "F", "G", "H"];

function LetterWheelPreview() {
  // Drawn as well. It keeps turning the same way, one letter a beat, so it never spins back.
  const tick = useTick(900);
  return (
    <span className="landing-preview-wheel" style={{ rotate: `${tick * -45}deg` }}>
      {wheelLetters.map((letter, index) => (
        <i
          key={letter}
          data-active={tick % wheelLetters.length === index ? "" : undefined}
          style={{ "--turn": `${index * 45}deg` } as CSSProperties}
        >
          {letter}
        </i>
      ))}
    </span>
  );
}

const STRETCH_MARKS = 5;

function StretchRailPreview() {
  // Drawn as well. The tall mark moves down the rail and the others make room for it.
  const tick = useTick(800);
  return (
    <span className="landing-preview-stretch">
      {Array.from({ length: STRETCH_MARKS }, (_, index) => (
        <i key={index} data-active={tick % STRETCH_MARKS === index ? "" : undefined} />
      ))}
    </span>
  );
}

/** Where each little card lies in the heap: across, down and its turn. */
const pileSpots = [
  ["-0.55rem", "-0.3rem", "-12deg"],
  ["0.6rem", "-0.4rem", "9deg"],
  ["-0.35rem", "0.45rem", "6deg"],
  ["0.5rem", "0.35rem", "-8deg"],
];

function TidyPilePreview() {
  // Drawn as well. The cards heap up, then tidy into two rows, and heap up again.
  const tick = useTick(1400);
  return (
    <span className="landing-preview-pile" data-tidy={tick % 2 === 1 ? "" : undefined}>
      {pileSpots.map(([x, y, turn], index) => (
        <i key={index} style={{ "--x": x, "--y": y, "--turn": turn } as CSSProperties} />
      ))}
    </span>
  );
}

/** In ring order: the first sits at the top and the rest go round clockwise. */
export const showcasePreviews: Record<string, () => ReactNode> = {
  "particle-menu": ParticleMenuPreview,
  "letter-wheel": LetterWheelPreview,
  "stretch-rail": StretchRailPreview,
  "section-rail": SectionRailPreview,
  "card-vortex": CardVortexPreview,
  "tidy-pile": TidyPilePreview,
  "film-reel": FilmReelPreview,
  "page-slivers": PageSliversPreview,
};
