import { defineConfig } from "astro/config";
import mdx from '@astrojs/mdx';
import react from "@astrojs/react";

import sitemap from "@astrojs/sitemap";

// https://astro.build/config
export default defineConfig({
  site: 'https://matthieucaron.fr',
  // Astro 7 defaults to 'jsx', which drops the whitespace between inline elements written on
  // separate lines ("now · Get in touch" would render as "now·Get in touch"). Keep the v5 behavior.
  compressHTML: true,
  vite: {
    build: {
      // Lightning CSS drops vendor prefixes it thinks no browser needs. Name the browsers we
      // support so it keeps -webkit-backdrop-filter for Safari before 18.
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'],
    },
  },
  integrations: [
    mdx(),
    react(),
    sitemap({
      // /fun/* are standalone playgrounds without metadata, keep them out of search.
      filter: (page) => !new URL(page).pathname.startsWith("/fun/"),
    }),
  ],
  markdown: {
    shikiConfig: {
      themes: {
        light: 'vitesse-light',
        dark: 'vesper'
      },
      defaultColor: false,
      langs: [],
      wrap: false,
      transformers: []
    }
  }
});