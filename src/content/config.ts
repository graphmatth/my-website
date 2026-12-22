import { z, defineCollection } from "astro:content";
const worksCollection = defineCollection({
  type: "content",
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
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
