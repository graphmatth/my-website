export const SITE = {
  url: "https://matthieucaron.fr",
  name: "Matthieu Caron",
  title: "Matthieu Caron – Frontend developer",
  jobTitle: "Frontend developer",
  description:
    "Portfolio of Matthieu Caron, a frontend developer crafting intuitive and engaging user interfaces for products, design systems and websites.",
  image: "/og-image.jpg",
  imageAlt: "Matthieu Caron – Frontend developer",
  twitter: "@graphmatth",
  sameAs: [
    "https://x.com/graphmatth",
    "https://github.com/graphmatth",
    "https://www.linkedin.com/in/matthieu-caron/",
  ],
};

/** Order of the works on the home page. */
export const WORKS_ORDER = [
  "design-system",
  "goodmed-application",
  "goodmed-website",
  "gomojo",
  "qomon",
];

export const byWorksOrder = (a: { slug: string }, b: { slug: string }) =>
  WORKS_ORDER.indexOf(a.slug) - WORKS_ORDER.indexOf(b.slug);

export const ids = {
  person: `${SITE.url}/#person`,
  website: `${SITE.url}/#website`,
};

export const personSchema = {
  "@type": "Person",
  "@id": ids.person,
  name: SITE.name,
  jobTitle: SITE.jobTitle,
  url: `${SITE.url}/`,
  image: `${SITE.url}${SITE.image}`,
  sameAs: SITE.sameAs,
  knowsAbout: [
    "Frontend development",
    "Design systems",
    "React",
    "React Native",
    "Vue.js",
    "Technical SEO",
  ],
};

export const websiteSchema = {
  "@type": "WebSite",
  "@id": ids.website,
  url: `${SITE.url}/`,
  name: SITE.name,
  description: SITE.description,
  inLanguage: "en",
  publisher: { "@id": ids.person },
};

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
