import { z, defineCollection } from "astro:content";
const worksCollection = defineCollection({
  type: "content",
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      /** What it is, in two or three words ("Mobile app"). Shown next to the title. */
      kind: z.string(),
      /** One or two sentences under the title: what it is and what I did. */
      lede: z.string(),
      role: z.string(),
      company: z.string(),
      platform: z.string(),
      /** Shown only when known. */
      year: z.string().optional(),
      /** A measured result, shown with the facts when there is one. */
      outcome: z
        .object({
          value: z.string(),
          label: z.string(),
          /** Draws a rising-trend icon next to the value. */
          trend: z.literal("up").optional(),
        })
        .optional(),
      /** Raster image used for social previews (SVG is not supported there). */
      cover: image().optional(),
      coverAlt: z.string().optional(),
      stack: z.array(z.string()).default([]),
      draft: z.boolean().optional(),
    }),
});

export const collections = {
  works: worksCollection,
};
