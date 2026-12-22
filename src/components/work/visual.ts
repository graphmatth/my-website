import type { ImageMetadata } from "astro";

/** A card in a home row: a screenshot, a phone recording, or the design system diagram. */
export type Visual =
  | { kind: "image"; src: ImageMetadata; alt: string; fit?: "contain" | "frame" }
  | { kind: "video"; src: string; label: string }
  | { kind: "diagram"; label: string };
