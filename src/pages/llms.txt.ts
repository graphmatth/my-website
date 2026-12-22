import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { SITE, byWorksOrder } from "../seo";

// https://llmstxt.org – a plain Markdown summary of the site for AI assistants.
export const GET: APIRoute = async () => {
  const works = (
    await getCollection("works", ({ data }) => !data.draft)
  ).sort(byWorksOrder);

  const body = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    "## Selected works",
    "",
    ...works.map(
      (work) =>
        `- [${work.data.title}](${SITE.url}/${work.slug}/): ${work.data.description}`,
    ),
    "",
    "## Contact",
    "",
    ...SITE.sameAs.map((url) => `- ${url}`),
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
