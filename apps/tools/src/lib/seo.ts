/** Structured data every tool page shares (.arch/0008). */
import { SITE, href, type Locale } from "./site.ts";
import type { Tool } from "./tools.ts";

type JsonLd = Record<string, unknown>;

/** The tool as a free web application, and its place under 400bc.com. */
export function toolLd(tool: Tool, lang: Locale, faq?: [string, string][]): JsonLd[] {
  const url = SITE + href(tool.slug, lang);
  const out: JsonLd[] = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: tool[lang],
      url,
      inLanguage: lang,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "NPR" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "400bc.com", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: tool[lang], item: url },
      ],
    },
  ];
  if (faq?.length)
    out.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    });
  return out;
}
