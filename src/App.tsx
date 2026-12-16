/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { Link, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { APIProvider } from "@vis.gl/react-google-maps";
import { MapsStatusContext } from "./context/MapsStatusContext";
import { Header } from "./components/Header";
import { HomePage } from "./components/HomePage";
import { ServicesSection } from "./components/ServicesSection";
import { WinterHelpSection } from "./components/WinterHelpSection";
import { WorkGallerySection } from "./components/WorkGallerySection";
import { AboutAndAreasSection } from "./components/AboutAndAreasSection";
import { QuoteSection } from "./components/QuoteSection";
import { BossAuthProvider } from "./context/BossAuthContext";
import { BossAuthGate } from "./components/BossAuthGate";
import { Footer } from "./components/Footer";
import { ALL_LANDING_PAGES, AREA_LANDING_PAGES, SERVICE_LANDING_PAGES } from "./data/landingPages";
import { LandingPage } from "./components/LandingPage";
import { SITE_ORIGIN } from "./lib/siteOrigin";

const BlogSection = lazy(() => import("./components/BlogSection").then((module) => ({ default: module.BlogSection })));
const GmailWorkspaceSection = lazy(() => import("./components/GmailWorkspaceSection").then((module) => ({ default: module.GmailWorkspaceSection })));
const SitemapGeneratorSection = lazy(() => import("./components/SitemapGeneratorSection").then((module) => ({ default: module.SitemapGeneratorSection })));
const SocialPostStudio = lazy(() => import("./components/SocialPostStudio"));
const BossQuartersHub = lazy(() => import("./components/BossQuartersHub"));

let articleChunkPromise: Promise<unknown> | undefined;

function prefetchArticleChunk() {
  articleChunkPromise ??= import("./data/articles");
}

const MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || "";

const LEGACY_HASH_ROUTES: Record<string, string> = {
  "#services": "/services",
  "#compare": "/services#compare",
  "#winter": "/winter-help",
  "#work": "/our-work",
  "#about": "/about",
  "#areas": "/about#areas",
  "#financing": "/about#financing",
  "#faq": "/about#faq",
  "#handbook": "/blog",
  "#quote": "/quote",
  "#gmail": "/gmail",
};

function ScrollAndHashManager() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (pathname === "/" && hash) {
      if (hash.startsWith("#guide/")) {
        const slug = hash.slice("#guide/".length);
        navigate(`/blog/${slug}`, { replace: true });
        return;
      }
      if (hash.startsWith("#faq-")) {
        navigate(`/about${hash}`, { replace: true });
        return;
      }
      const mapped = LEGACY_HASH_ROUTES[hash];
      if (mapped) {
        navigate(mapped, { replace: true });
        return;
      }
    }

    if (hash) {
      const targetId = hash.slice(1);
      requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
      });
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname, hash, navigate]);

  return null;
}

function RoutePrefetcher() {
  useEffect(() => {
    const prefetchFromIntent = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>('a[href^="/blog/"]');
      if (link) prefetchArticleChunk();
    };

    document.addEventListener("pointerover", prefetchFromIntent, { passive: true });
    document.addEventListener("focusin", prefetchFromIntent, { passive: true });
    return () => {
      document.removeEventListener("pointerover", prefetchFromIntent);
      document.removeEventListener("focusin", prefetchFromIntent);
    };
  }, []);

  return null;
}

const DEFAULT_META = {
  title: "Paul's Roofing | Metal & Shingle Roofing Quispamsis NB",
  description:
    "Metal roofing and IKO/BP shingles in Quispamsis, Saint John, Hampton and Southern New Brunswick. Free quotes, expert installation and 24/7 emergency leak repair.",
};

const ROUTE_META: Record<string, { title: string; description: string }> = {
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
  "/services/metal-roofing": {
    title: "Metal Roofing | Southern New Brunswick | Paul's Roofing",
    description: "Standing-seam metal roofing for homes across Quispamsis, Rothesay, Saint John, Hampton and Southern New Brunswick.",
  },
  "/services/roof-replacement": {
    title: "Roof Replacement | Southern New Brunswick | Paul's Roofing",
    description: "Roof replacement with clear, itemized plans for metal or architectural shingles across Southern New Brunswick.",
  },
  "/services/emergency-leak-repair": {
    title: "24/7 Emergency Roof Leak Repair | Paul's Roofing",
    description: "Emergency roof leak and storm-damage repair across Quispamsis, Rothesay, Saint John, Hampton and Southern New Brunswick.",
  },
  "/services/ice-dam-help": {
    title: "Ice Dam Help | Southern New Brunswick | Paul's Roofing",
    description: "Ice dam inspection, prevention and winter roof help for homes across Southern New Brunswick.",
  },
  "/areas/quispamsis": {
    title: "Roofing in Quispamsis, NB | Paul's Roofing",
    description: "Metal roofing, roof replacement, shingles, repairs and free inspections in Quispamsis, New Brunswick.",
  },
  "/areas/rothesay": {
    title: "Roofing in Rothesay, NB | Paul's Roofing",
    description: "Metal roofing, roof replacement, flashing, chimney repair and free inspections in Rothesay, New Brunswick.",
  },
  "/areas/saint-john": {
    title: "Roofing in Saint John, NB | Paul's Roofing",
    description: "Roof replacement, metal roofing, storm repairs and emergency leak service in Saint John, New Brunswick.",
  },
  "/areas/hampton": {
    title: "Roofing in Hampton, NB | Paul's Roofing",
    description: "Metal roofing, architectural shingles, roof replacement and inspections in Hampton, New Brunswick.",
  },
  "/areas/sussex": {
    title: "Roofing in Sussex, NB | Paul's Roofing",
    description: "Roof replacement, metal roofing, ice dam help and inspections in Sussex, New Brunswick.",
  },
};

function setMetaContent(selector: string, content: string) {
  const element = document.querySelector<HTMLMetaElement>(selector);
  if (element) element.content = content;
}

function RouteMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const landingPage = ALL_LANDING_PAGES.find((page) => page.path === pathname);
    const isPrivate = ["/boss-quarters", "/gmail", "/social", "/sitemap"].some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );

    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = isPrivate ? "noindex, nofollow" : "index, follow";

    const applyMetadata = (meta: { title: string; description: string }, canonicalPath = pathname) => {
      const canonicalUrl = `${SITE_ORIGIN}${canonicalPath === "/" ? "/" : canonicalPath}`;
      document.title = meta.title;
      setMetaContent('meta[name="description"]', meta.description);
      setMetaContent('meta[property="og:title"]', meta.title);
      setMetaContent('meta[property="og:description"]', meta.description);
      setMetaContent('meta[property="og:url"]', canonicalUrl);
      setMetaContent('meta[name="twitter:title"]', meta.title);
      setMetaContent('meta[name="twitter:description"]', meta.description);

      const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (canonical) canonical.href = canonicalUrl;
    };

    if (landingPage) {
      applyMetadata(
        { title: `${landingPage.title} | Paul's Roofing`, description: landingPage.description },
        landingPage.path
      );
      return;
    }

    if (!pathname.startsWith("/blog/")) {
      applyMetadata(ROUTE_META[pathname] ?? DEFAULT_META);
      return;
    }

    let cancelled = false;
    void import("./data/articles").then(({ ARTICLES }) => {
      if (cancelled) return;
      const article = ARTICLES.find((item) => `/blog/${item.id}` === pathname);
      if (article) {
        applyMetadata(
          { title: `${article.title} | Paul's Roofing`, description: article.excerpt },
          `/blog/${article.id}`
        );
      } else {
        applyMetadata(DEFAULT_META);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return null;
}

function NotFoundPage() {
  return (
    <section className="py-16 lg:py-20 bg-[#EFF5FB] min-h-[60vh]">
      <div className="max-w-xl mx-auto px-4 text-center space-y-4">
        <p className="text-xs font-bold tracking-wider uppercase text-[#0B6CB8]">Page not found</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#081A33]">
          We couldn&apos;t find that page
        </h1>
        <p className="text-base text-[#47617F]">
          Use the links below to head back home, browse roofing guides, or request a free quote.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 min-h-11 rounded-lg bg-[#081A33] hover:bg-[#0B6CB8] text-white font-display text-sm font-bold"
          >
            Back to Home
          </Link>
          <Link
            to="/quote"
            className="inline-flex items-center justify-center px-5 py-2.5 min-h-11 rounded-lg bg-[#0E8FE8] hover:bg-[#0B6CB8] text-white font-display text-sm font-bold"
          >
            Get a Free Quote
          </Link>
        </div>
      </div>
    </section>
  );
}

function OptionalMapsProvider({ children }: { children: ReactNode }) {
  if (!MAPS_API_KEY) {
    return <>{children}</>;
  }
  return (
    <APIProvider apiKey={MAPS_API_KEY} language="en" region="CA">
      {children}
    </APIProvider>
  );
}

function RouteLoadingFallback() {
  return (
    <section className="min-h-[50vh] flex items-center justify-center bg-[#EFF5FB] px-4">
      <p className="text-sm font-semibold text-[#47617F]">Loading page…</p>
    </section>
  );
}

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setQuotaExceeded(true);
    };
    window.addEventListener("gmp-quota-exceeded", handleQuotaExceeded);
    return () => {
      window.removeEventListener("gmp-quota-exceeded", handleQuotaExceeded);
    };
  }, []);

  return (
    <MapsStatusContext.Provider
      value={{ hasApiKey: Boolean(MAPS_API_KEY), quotaExceeded }}
    >
      <BossAuthProvider>
        <OptionalMapsProvider>
          <div className="min-h-screen flex flex-col bg-white text-[#2A3D57]">
            {quotaExceeded && (
              <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-[60] shadow-sm">
                <span>
                  Google Maps Platform quota reached. If you are the app owner, visit{" "}
                  <a
                    href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-semibold text-amber-950 hover:text-amber-800"
                  >
                    maps developer site
                  </a>{" "}
                  for instructions to update your account.
                </span>
              </div>
            )}
            <RouteMetadata />
            <RoutePrefetcher />
            <ScrollAndHashManager />
            <Header />
            <Suspense fallback={<RouteLoadingFallback />}>
              <main id="main-content" className="flex-1">
                <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/services" element={<ServicesSection />} />
                {SERVICE_LANDING_PAGES.map((page) => (
                  <Route key={page.path} path={page.path} element={<LandingPage page={page} />} />
                ))}
                <Route path="/winter-help" element={<WinterHelpSection />} />
                <Route path="/our-work" element={<WorkGallerySection />} />
                <Route path="/about" element={<AboutAndAreasSection />} />
                {AREA_LANDING_PAGES.map((page) => (
                  <Route key={page.path} path={page.path} element={<LandingPage page={page} />} />
                ))}
                <Route path="/blog" element={<BlogSection />} />
                <Route path="/blog/:slug" element={<BlogSection />} />
                <Route path="/quote" element={<QuoteSection />} />
                <Route
                  path="/gmail"
                  element={
                    <BossAuthGate>
                      <GmailWorkspaceSection />
                    </BossAuthGate>
                  }
                />
                <Route
                  path="/social"
                  element={
                    <BossAuthGate>
                      <SocialPostStudio />
                    </BossAuthGate>
                  }
                />
                <Route
                  path="/boss-quarters"
                  element={
                    <BossAuthGate>
                      <BossQuartersHub />
                    </BossAuthGate>
                  }
                />
                <Route path="/sitemap" element={<SitemapGeneratorSection />} />
                <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </main>
              <Footer />
            </Suspense>
          </div>
        </OptionalMapsProvider>
      </BossAuthProvider>
    </MapsStatusContext.Provider>
  );
}
