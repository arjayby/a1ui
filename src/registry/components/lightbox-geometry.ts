/** Room kept clear around the fitted image for the close button, arrows and caption. */
const EDGE = 64;
const RADIUS = 4;

export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type Box = Point & Size;
export type Origin = Box & { radius: number };
export type Sample = Point & { t: number };

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
export const between = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Apple's rubber band: the further past the edge, the less the content follows. */
export function rubberBand(overshoot: number, dimension: number) {
  return (overshoot * dimension * 0.55) / (dimension + 0.55 * Math.abs(overshoot));
}

/** Follows 1:1 inside the range and resists progressively outside it. */
export function band(value: number, min: number, max: number, dimension: number, elastic: boolean) {
  if (!elastic) return clamp(value, min, max);
  if (value < min) return min + rubberBand(value - min, dimension);
  if (value > max) return max + rubberBand(value - max, dimension);
  return value;
}

/** Where a release at this velocity (px/s) would coast to, the way scrolling decelerates. */
export function project(velocity: number, deceleration = 0.998) {
  return ((velocity / 1000) * deceleration) / (1 - deceleration);
}

/** Pointer velocity in px/s over the last 100ms. A pointer that paused before lifting has none. */
export function releaseVelocity(samples: Sample[], now: number): Point {
  const last = samples[samples.length - 1];
  if (!last || now - last.t > 80) return { x: 0, y: 0 };
  const first = samples.find((sample) => last.t - sample.t <= 100) ?? last;
  const seconds = (last.t - first.t) / 1000;
  if (seconds <= 0) return { x: 0, y: 0 };
  return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
}

/** The largest box of this aspect ratio that fits the stage, never larger than the declared size. */
export function fitBox(stage: Size, aspect: number, declared?: Size): Box {
  const side = stage.width >= 640 ? EDGE : 0;
  const availableWidth = Math.max(1, stage.width - side * 2);
  const availableHeight = Math.max(1, stage.height - EDGE * 2);
  let width = availableWidth;
  let height = width / aspect;
  if (height > availableHeight) {
    height = availableHeight;
    width = height * aspect;
  }
  if (declared && width > declared.width) ({ width, height } = declared);
  return { x: (stage.width - width) / 2, y: (stage.height - height) / 2, width, height };
}

/** How far a fitted image can pan at this zoom before an edge would come into view. */
export function panLimit(fit: Size, stage: Size, scale: number): Point {
  return {
    x: Math.max(0, (fit.width * scale - stage.width) / 2),
    y: Math.max(0, (fit.height * scale - stage.height) / 2),
  };
}

/** The clip of an image that is not cropped. */
export const UNCROPPED = `inset(0px round ${RADIUS}px)`;

/**
 * An image on its way from its thumbnail (`travel` 0) to its fitted box (1). `slideLeft` is where the
 * image's slide currently starts on screen, so the thumbnail end stays put while the track moves.
 */
export function travelPose(thumbnail: Origin, box: Box, slideLeft: number, travel: number) {
  const eased = clamp(travel, 0, 1);
  // At the thumbnail the image covers it like `object-fit: cover`, and the clip crops the overflow.
  const cover = Math.max(thumbnail.width / box.width, thumbnail.height / box.height);
  const startX = thumbnail.x + thumbnail.width / 2 - (slideLeft + box.x + box.width / 2);
  const startY = thumbnail.y + thumbnail.height / 2 - (box.y + box.height / 2);
  const insetX = mix(Math.max(0, (box.width - thumbnail.width / cover) / 2), 0, eased);
  const insetY = mix(Math.max(0, (box.height - thumbnail.height / cover) / 2), 0, eased);
  const radius = mix(thumbnail.radius / cover, RADIUS, eased);
  return {
    x: mix(startX, 0, travel),
    y: mix(startY, 0, travel),
    scale: mix(cover, 1, travel),
    clip: `inset(${insetY}px ${insetX}px round ${radius}px)`,
  };
}
