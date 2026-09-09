import type { Transition, Variants } from "motion/react";

/**
 * One cohesive motion system for Trove.
 * Two motions only: a single "settle" ease for opacity/position fades,
 * and one spring family for anything that physically moves or morphs.
 * Every animated component imports from here — no inline magic numbers.
 */

// Durations (seconds)
export const DUR = {
  micro: 0.14,
  base: 0.32,
  expressive: 0.55,
} as const;

// Single signature ease for enter/exit "settle" (easeOutExpo-like)
export const EASE = [0.22, 1, 0.36, 1] as const;

// One spring family for physical elements (nav pill, shared element, pills)
export const SPRING: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 38,
  mass: 1,
};

// Softer spring for big travel (sheets)
export const SPRING_SOFT: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 30,
  mass: 1,
};

// Snappier spring for the shared-element artwork expand / shrink
export const SPRING_HERO: Transition = {
  type: "spring",
  stiffness: 440,
  damping: 36,
  mass: 0.9,
};

// Pre-built transition objects
export const T = {
  micro: { duration: DUR.micro, ease: EASE } as Transition,
  base: { duration: DUR.base, ease: EASE } as Transition,
  expressive: { duration: DUR.expressive, ease: EASE } as Transition,
};

// Per-card stagger delay (clamped so long lists don't lag)
export const STAGGER = 0.04;
export const STAGGER_MAX_ITEMS = 12;

export function staggerDelay(index: number) {
  return Math.min(index, STAGGER_MAX_ITEMS) * STAGGER;
}

// Reusable variants ---------------------------------------------------------

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { ...T.base, delay: staggerDelay(i) },
  }),
  // Instant exit: in Item Detail the title/tags must vanish the moment you
  // close so they never linger over the grid during the artwork's shrink.
  exit: { opacity: 0, transition: { duration: 0 } },
};

export const pushRight: Variants = {
  hidden: { x: "100%" },
  show: { x: 0, transition: T.expressive },
  exit: { x: "100%", transition: { duration: DUR.base, ease: EASE } },
};

export const slideUp: Variants = {
  hidden: { y: "100%" },
  show: { y: 0, transition: SPRING_SOFT },
  exit: { y: "100%", transition: { duration: DUR.base, ease: EASE } },
};

export const scrim: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: T.base },
  exit: { opacity: 0, transition: T.base },
};

// Opacity-only wrapper — used for the Item Detail overlay so the shared
// `layoutId` hero can morph (expand) without a competing transform.
export const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: T.expressive },
  exit: { opacity: 0, transition: T.base },
};

// Opening an existing collection: the screen expands outward into place,
// then its content fades in (see CollectionDetail's inner delayed fade).
export const expandIn: Variants = {
  hidden: { opacity: 0, scale: 0.9 },
  show: { opacity: 1, scale: 1, transition: SPRING_SOFT },
  exit: { opacity: 0, scale: 0.93, transition: { duration: DUR.base, ease: EASE } },
};

// Landing on a just-created collection: the screen settles inward (eases
// down from slightly larger) so it feels like arriving, not sliding in.
export const settleIn: Variants = {
  hidden: { opacity: 0, scale: 1.08 },
  show: { opacity: 1, scale: 1, transition: SPRING_SOFT },
  exit: { opacity: 0, scale: 1.05, transition: { duration: DUR.base, ease: EASE } },
};

export const tabContent: Variants = {
  hidden: (dir: number = 1) => ({ opacity: 0, x: 8 * dir }),
  show: { opacity: 1, x: 0, transition: T.base },
  exit: (dir: number = 1) => ({
    opacity: 0,
    x: -8 * dir,
    transition: { duration: DUR.micro, ease: EASE },
  }),
};
