import { ArrowRight, Check, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { CONTACT, PROCESS_STEPS, SERVICE_AREAS } from "../data/siteContent";
import type { AreaLandingPage, ServiceLandingPage } from "../data/landingPages";
import { SITE_ORIGIN } from "../lib/siteOrigin";

const BUSINESS_ID = `${SITE_ORIGIN}/#business`;

function SchemaMarkup({ page }: { page: ServiceLandingPage | AreaLandingPage }) {
  const isService = page.kind === "service";
  const areaServed = isService
    ? SERVICE_AREAS.map((area) => area.town)
    : [page.town];
  const serviceName = isService ? page.name : `Roofing services in ${page.town}`;
  const serviceDescription = page.description;
  const business = {
    "@type": ["RoofingContractor", "LocalBusiness"],
    "@id": BUSINESS_ID,
    name: "Paul's Roofing",
    url: SITE_ORIGIN,
    telephone: "+15062714162",
    email: "paulcarey802@gmail.com",
    image: `${SITE_ORIGIN}${page.image}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Quispamsis",
      addressRegion: "NB",
      addressCountry: "CA",
    },
    areaServed,
    sameAs: [CONTACT.facebookHref],
  };
  const service = {
    "@type": "Service",
    "@id": `${SITE_ORIGIN}${page.path}#service`,
    name: serviceName,
    serviceType: serviceName,
    description: serviceDescription,
    url: `${SITE_ORIGIN}${page.path}`,
    provider: { "@id": BUSINESS_ID },
    areaServed,
  };
  const breadcrumb = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_ORIGIN },
      {
        "@type": "ListItem",
        position: 2,
        name: isService ? "Services" : "Service Areas",
        item: `${SITE_ORIGIN}${isService ? "/services" : "/about#areas"}`,
      },
      { "@type": "ListItem", position: 3, name: isService ? page.name : page.town, item: `${SITE_ORIGIN}${page.path}` },
    ],
  };

  return (
    <script type="application/ld+json">
      {JSON.stringify({ "@context": "https://schema.org", "@graph": [business, service, breadcrumb] })}
    </script>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#081A33]">{children}</h2>;
}

export function LandingPage({ page }: { page: ServiceLandingPage | AreaLandingPage }) {
  const navigate = useNavigate();
  const isService = page.kind === "service";
  const quoteState = isService
    ? {
        projectType: page.quoteProjectType,
        roofType: page.quoteRoofType,
        description: `Interested in ${page.name.toLowerCase()} services.`,
      }
    : {
        town: page.town,
        description: `I am looking for roofing services in ${page.town}.`,
      };

  function openQuote() {
    navigate("/quote", { state: { ...quoteState, timestamp: Date.now() } });
  }

  return (
    <>
      <SchemaMarkup page={page} />
      <section className="bg-[#EFF5FB] border-b border-[#C3D6EA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <nav aria-label="Breadcrumb" className="text-xs sm:text-sm text-[#47617F]">
            <Link to="/" className="hover:text-[#0B6CB8] hover:underline">Home</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <Link to={isService ? "/services" : "/about#areas"} className="hover:text-[#0B6CB8] hover:underline">
              {isService ? "Services" : "Service Areas"}
            </Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="font-semibold text-[#081A33]">{isService ? page.name : page.town}</span>
          </nav>
        </div>
      </section>

      <div>
        <section className="bg-white py-12 lg:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7">
                <p className="text-xs font-bold tracking-wider uppercase text-[#0B6CB8]">{page.eyebrow}</p>
                <h1 className="mt-2 font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#081A33] leading-tight">
                  {page.title}
                </h1>
                <p className="mt-5 text-lg text-[#2A3D57] leading-relaxed max-w-2xl">{page.intro}</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={openQuote}
                    className="btn-quote-glow inline-flex items-center gap-2 px-5 py-3 min-h-12 font-display text-sm font-extrabold cursor-pointer"
                  >
                    Get a free quote <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href={CONTACT.phoneHref}
                    className="btn-call-glow inline-flex items-center gap-2 px-5 py-3 min-h-12 font-display text-sm font-extrabold"
                  >
                    <Phone className="w-4 h-4 text-[#45BCFF]" />
                    {isService && page.slug === "emergency-leak-repair" ? "Call 24/7" : "Call Paul"}
                  </a>
                </div>
                <p className="mt-4 text-xs sm:text-sm text-[#47617F]">
                  Free inspections · Itemized quotes · Southern New Brunswick
                </p>
              </div>
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-[#C3D6EA] bg-[#081A33] shadow-sm">
                  <img src={page.image} alt={page.imageAlt} className="w-full h-auto block" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#081A33] py-8">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {page.highlights.map((highlight) => (
              <div key={highlight} className="flex items-start gap-2.5 text-white text-sm sm:text-base">
                <Check className="w-5 h-5 text-[#45BCFF] shrink-0 mt-0.5" />
                <span>{highlight}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white py-12 lg:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              {page.sections.map((section) => (
                <article key={section.heading} className="rounded-2xl border border-[#C3D6EA] bg-[#EFF5FB]/60 p-6 sm:p-8">
                  <SectionHeading>{section.heading}</SectionHeading>
                  <p className="mt-4 text-base text-[#2A3D57] leading-relaxed">{section.body}</p>
                </article>
              ))}
            </div>

            <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7">
                <p className="text-xs font-bold tracking-wider uppercase text-[#0B6CB8]">A straightforward process</p>
                <SectionHeading>What happens next</SectionHeading>
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {PROCESS_STEPS.map((step) => (
                    <div key={step.num} className="rounded-xl border border-[#C3D6EA] bg-white p-5">
                      <div className="font-display text-sm font-extrabold text-[#0B6CB8]">{step.num}.</div>
                      <h3 className="mt-1 font-display text-lg font-bold text-[#081A33]">{step.title}</h3>
                      <p className="mt-1.5 text-sm text-[#47617F] leading-relaxed">{step.description}</p>
                    </div>
                  ))}
                </div>
              </div>
              <aside className="lg:col-span-5 rounded-2xl border border-[#C3D6EA] bg-[#E4EFFA] p-6 sm:p-8">
                <ShieldCheck className="w-8 h-8 text-[#0B6CB8]" />
                <h2 className="mt-4 font-display text-2xl font-extrabold text-[#081A33]">Straight work, done right.</h2>
                <p className="mt-3 text-sm sm:text-base text-[#2A3D57] leading-relaxed">
                  Paul brings over 30 years of roofing experience, premium material options and a plain-language quote to every conversation.
                </p>
                <Link to="/services" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#0B6CB8] hover:underline">
                  Compare all services <ArrowRight className="w-4 h-4" />
                </Link>
              </aside>
            </div>
          </div>
        </section>

        <section className="bg-[#EFF5FB] border-y border-[#C3D6EA] py-12 lg:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-bold tracking-wider uppercase text-[#0B6CB8]">Questions homeowners ask</p>
            <SectionHeading>{isService ? `About ${page.shortLabel}` : `Roofing questions in ${page.town}`}</SectionHeading>
            <div className="mt-6 space-y-4">
              {page.faqs.map((faq) => (
                <details key={faq.question} className="group rounded-xl border border-[#C3D6EA] bg-white px-5 py-4">
                  <summary className="cursor-pointer list-none pr-8 font-display text-base sm:text-lg font-bold text-[#081A33] marker:hidden">
                    {faq.question}
                  </summary>
                  <p className="mt-3 border-t border-[#EFF5FB] pt-3 text-sm sm:text-base text-[#2A3D57] leading-relaxed">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#081A33] py-12 lg:py-14">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <MapPin className="mx-auto w-7 h-7 text-[#45BCFF]" />
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold text-white">Ready for a straight answer?</h2>
            <p className="mt-3 text-base text-[#C9DDF3]">Request a free inspection and itemized quote, or call Paul if the roof cannot wait.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={openQuote} className="btn-quote-glow inline-flex items-center gap-2 px-5 py-3 min-h-12 font-display text-sm font-extrabold cursor-pointer">
                Start a free quote <ArrowRight className="w-4 h-4" />
              </button>
              <a href={CONTACT.phoneHref} className="btn-call-glow inline-flex items-center gap-2 px-5 py-3 min-h-12 font-display text-sm font-extrabold">
                <Phone className="w-4 h-4 text-[#45BCFF]" /> Call {CONTACT.phoneDisplay}
              </a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
