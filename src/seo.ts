export const SITE = {
  url: "https://matthieucaron.fr",
  name: "Matthieu Caron",
  // Name first, both roles in the title: what people search for, in the order they search it.
  title: "Matthieu Caron – Monetization & Growth Engineer",
  jobTitle: "Monetization & Growth Engineer",
  description:
    "Matthieu Caron, growth engineer at Luni. Backend for payments and subscriptions in consumer apps: Stripe, Paddle, webhooks, entitlements.",
  image: "/og-image.jpg",
  imageAlt: "Matthieu Caron – Monetization & Growth Engineer",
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
  givenName: "Matthieu",
  familyName: "Caron",
  jobTitle: SITE.jobTitle,
  description: SITE.description,
  hasOccupation: [
    { "@type": "Occupation", name: "Monetization engineer" },
    { "@type": "Occupation", name: "Growth engineer" },
  ],
  url: `${SITE.url}/`,
  image: `${SITE.url}${SITE.image}`,
  sameAs: SITE.sameAs,
  worksFor: { "@type": "Organization", name: "Luni" },
  knowsAbout: [
    "Monetization engineering",
    "Payments and subscriptions",
    "Stripe",
    "Paddle",
    "PayPal",
    "Webhooks",
    "Entitlements",
    "Growth engineering",
    "Conversion funnels",
    "Deep linking",
    "Product analytics",
    "Frontend development",
    "Design systems",
    "Next.js",
    "React",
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
