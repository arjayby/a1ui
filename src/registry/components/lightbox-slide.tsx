"use client";

import { motion, motionValue, useTransform } from "motion/react";

import type { Box, Origin, Point } from "./lightbox-geometry";

/** The motion of one image. Each has its own, so an image that was paged away from settles by itself. */
function createSlide(travel: number) {
  const slide = {
    /** The image's trip: 0 at the thumbnail, 1 fitted to the screen. */
    flight: motionValue(travel),
    /** The thumbnail's live rectangle, or null when there is none to travel to. */
    origin: motionValue<Origin | null>(null),
    zoom: motionValue(1),
    panX: motionValue(0),
    panY: motionValue(0),
  };
  // Motion stops an animation once nothing listens to its value. A long jump takes an image out of
  // the rendered range while it is still settling, and it has to be at rest when it comes back.
  for (const value of [slide.flight, slide.zoom, slide.panX, slide.panY]) value.on("change", () => {});
  return slide;
}
type Slide = ReturnType<typeof createSlide>;

/** Looks up the motion of the image at a position. The one that opens starts at its thumbnail. */
export function createSlides(opened: number) {
  const slides = new Map([[opened, createSlide(0)]]);
  return (slot: number) => {
    let slide = slides.get(slot);
    if (!slide) slides.set(slot, (slide = createSlide(1)));
    return slide;
  };
}

/** The values a gesture leaves behind, with where each one rests. */
export const atRest = ({ zoom, panX, panY }: Slide) =>
  [
    [zoom, 1],
    [panX, 0],
    [panY, 0],
  ] as const;

export type Pose = Point & { scale: number; clip: string; opacity: number };

interface LightboxSlideProps {
  src: string;
  alt: string;
  thumbnail?: string;
  current: boolean;
  left: number;
  box: Box;
  /** Reads the image's pose from its motion values. */
  pose: () => Pose;
  reducedMotion: boolean;
  onAspect: (aspect: number) => void;
}

export function LightboxSlide({
  src,
  alt,
  thumbnail,
  current,
  left,
  box,
  pose: readPose,
  reducedMotion,
  onAspect,
}: LightboxSlideProps) {
  const pose = useTransform(readPose);
  const x = useTransform(() => pose.get().x);
  const y = useTransform(() => pose.get().y);
  const scale = useTransform(() => pose.get().scale);
  const clipPath = useTransform(() => pose.get().clip);
  const opacity = useTransform(() => pose.get().opacity);
  return (
    <div
      data-slot="lightbox-slide"
      aria-hidden={current ? undefined : true}
      className={`absolute inset-y-0 w-full ${reducedMotion ? "transition-opacity duration-200 ease-linear" : ""}`}
      style={{ left, opacity: reducedMotion && !current ? 0 : 1 }}
    >
      <motion.div
        data-slot="lightbox-image"
        data-current={current || undefined}
        className="bg-muted absolute bg-cover bg-center will-change-transform"
        style={{
          left: box.x,
          top: box.y,
          width: box.width,
          height: box.height,
          backgroundImage: thumbnail ? `url("${thumbnail}")` : undefined,
          x,
          y,
          scale,
          clipPath,
          opacity,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={current ? alt : ""}
          draggable={false}
          className="pointer-events-none size-full object-cover"
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget;
            if (naturalWidth && naturalHeight) onAspect(naturalWidth / naturalHeight);
          }}
        />
      </motion.div>
    </div>
  );
}
