import fs from "node:fs";
import path from "node:path";
import { ARTICLES } from "../src/data/articles";
import { ALL_LANDING_PAGES } from "../src/data/landingPages";

const SITE_ORIGIN = (process.env.VITE_SITE_ORIGIN?.trim() || "https://paulroof.vercel.app").replace(/\/$/, "");
const DIST_DIR = path.resolve("dist");
const BASE_HTML_PATH = path.join(DIST_DIR, "index.html");

const CORE_META: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Paul's Roofing | Metal & Shingle Roofing Quispamsis NB",
    description:
      "Metal roofing and IKO/BP shingles in Quispamsis, Saint John, Hampton and Southern New Brunswick. Free quotes, expert installation and 24/7 emergency leak repair.",
  },
  "/services": {
    title: "Roofing Services | Metal, Shingles & Repairs | Paul's Roofing",
    description:
      "Explore metal roofing, architectural shingles, soffit, fascia, gutters, chimney flashing and leak repair across Southern New Brunswick.",
  },
  "/winter-help": {
    title: "Winter Roof Help & 24/7 Emergency Repairs | Paul's Roofing",
    description:
      "Ice dam help, snow rails, winter inspections and emergency leak repair for homes across Quispamsis, Rothesay, Saint John and Southern New Brunswick.",
  },
  "/our-work": {
    title: "Our Roofing Work | Southern New Brunswick | Paul's Roofing",
    description:
      "See examples of metal roofing, roof replacements and exterior work completed by Paul's Roofing across Southern New Brunswick.",
  },
  "/about": {
    title: "About Paul's Roofing | Service Areas & FAQs",
    description:
      "Learn about Paul's Roofing, the communities we serve and answers to common roofing questions for homeowners in Southern New Brunswick.",
  },
  "/blog": {
    title: "Roofing Handbook | Advice for New Brunswick Homeowners",
    description:
      "Straight answers about metal roofs, shingles, ice dams, leaks, maintenance, costs and roofing contractors in Southern New Brunswick.",
  },
  "/quote": {
    title: "Get a Free Roofing Quote | Paul's Roofing Quispamsis NB",
    description:
      "Request a free itemized roofing quote or 24/7 emergency leak repair from Paul's Roofing in Quispamsis and Southern New Brunswick.",
  },
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("\"", "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function getRouteMeta(routePath: string) {
  const landingPage = ALL_LANDING_PAGES.find((page) => page.path === routePath);
  if (landingPage) {
    return {
      title: `${landingPage.title} | Paul's Roofing`,
      description: landingPage.description,
      image: landingPage.image,
    };
  }

  const article = routePath.startsWith("/blog/")
    ? ARTICLES.find((item) => `/blog/${item.id}` === routePath)
    : undefined;
  if (article) {
    return {
      title: `${article.title} | Paul's Roofing`,
      description: article.excerpt,
      image: article.image || "/images/blog-hero.webp",
    };
  }

  return { ...(CORE_META[routePath] || CORE_META["/"]), image: "/social-preview.jpg" };
}

function replaceMeta(html: string, selector: string, value: string): string {
  const escapedValue = escapeHtml(value);
  // Metadata attributes are emitted with double quotes. Do not exclude apostrophes
  // from the value: the business name is "Paul's Roofing".
  const pattern = new RegExp(`(<meta\\s+${selector}\\s+content=)"[^"]*"`, "i");
  return html.replace(pattern, `$1"${escapedValue}"`);
}

function replaceCanonical(html: string, canonicalUrl: string): string {
  return html.replace(/(<link\s+rel=["']canonical["']\s+href=)["'][^"']*["']/i, `$1"${escapeHtml(canonicalUrl)}"`);
}

function replaceTitle(html: string, title: string): string {
  return html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
}

function replaceBusinessJsonLd(html: string, canonicalUrl: string, imageUrl: string): string {
  return html.replace(
    /(<script\s+type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/i,
    (_match, start: string, _body: string, end: string) => {
      const json = {
        "@context": "https://schema.org",
        "@type": "RoofingContractor",
        "@id": `${SITE_ORIGIN}/#business`,
        name: "Paul's Roofing",
        url: canonicalUrl,
        image: imageUrl,
        telephone: "+15062714162",
        email: "paulcarey802@gmail.com",
        sameAs: ["https://www.facebook.com/profile.php?id=61577716957565"],
        address: {
          "@type": "PostalAddress",
          addressLocality: "Quispamsis",
          addressRegion: "NB",
          addressCountry: "CA",
        },
      };
      return `${start}\n      ${JSON.stringify(json, null, 2)}\n    ${end}`;
    }
  );
}

function buildHtml(baseHtml: string, routePath: string): string {
  const meta = getRouteMeta(routePath);
  const canonicalUrl = `${SITE_ORIGIN}${routePath === "/" ? "/" : routePath}`;
  const imageUrl = `${SITE_ORIGIN}${meta.image}`;
  let html = replaceTitle(baseHtml, meta.title);
  html = replaceMeta(html, 'name=["\']description["\']', meta.description);
  html = replaceMeta(html, 'property=["\']og:url["\']', canonicalUrl);
  html = replaceMeta(html, 'property=["\']og:title["\']', meta.title);
  html = replaceMeta(html, 'property=["\']og:description["\']', meta.description);
  html = replaceMeta(html, 'property=["\']og:image["\']', imageUrl);
  html = replaceMeta(html, 'name=["\']twitter:title["\']', meta.title);
  html = replaceMeta(html, 'name=["\']twitter:description["\']', meta.description);
  html = replaceMeta(html, 'name=["\']twitter:image["\']', imageUrl);
  html = replaceCanonical(html, canonicalUrl);
  return replaceBusinessJsonLd(html, canonicalUrl, imageUrl);
}

if (!fs.existsSync(BASE_HTML_PATH)) {
  throw new Error(`Expected Vite output at ${BASE_HTML_PATH}`);
}

const baseHtml = fs.readFileSync(BASE_HTML_PATH, "utf8");
const routes = [
  ...Object.keys(CORE_META),
  ...ALL_LANDING_PAGES.map((page) => page.path),
  ...ARTICLES.map((article) => `/blog/${article.id}`),
];
const uniqueRoutes = [...new Set(routes)];

for (const routePath of uniqueRoutes) {
  if (routePath === "/") {
    fs.writeFileSync(BASE_HTML_PATH, buildHtml(baseHtml, routePath));
    continue;
  }
  const outputDir = path.join(DIST_DIR, routePath.slice(1));
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, "index.html"), buildHtml(baseHtml, routePath));
}

const malformedSocialTitle = /"\s*s Roofing \| Metal &(?:amp;)? Shingle Roofing Quispamsis NB"/i;
const generatedHtml = uniqueRoutes.map((routePath) => {
  const filePath = routePath === "/"
    ? BASE_HTML_PATH
    : path.join(DIST_DIR, routePath.slice(1), "index.html");
  return { routePath, html: fs.readFileSync(filePath, "utf8") };
});

const invalidRoutes = generatedHtml
  .filter(({ html }) => malformedSocialTitle.test(html))
  .map(({ routePath }) => routePath);

if (invalidRoutes.length > 0) {
  throw new Error(`Malformed OG/Twitter title metadata found in: ${invalidRoutes.join(", ")}`);
}

console.log(`Prerendered SEO metadata for ${uniqueRoutes.length} public routes.`);
