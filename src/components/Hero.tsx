import { Link } from "react-router-dom";
import { Phone, Mail } from "lucide-react";
import { CONTACT } from "../data/siteContent";
import { ResponsiveImage } from "./ResponsiveImage";

export function Hero() {
  return (
    <section className="relative flex flex-col justify-end overflow-hidden min-h-[calc(100svh-4rem)] lg:min-h-[calc(100vh-4rem)] max-h-[820px] bg-[#050D20] text-white">
      {/* Background image with object-cover */}
      <div className="absolute inset-0 z-0">
        <ResponsiveImage
          src="/images/hero-winter-bridge.jpg"
          alt="Paul's Roofing winter banner featuring the snowy Damascus covered bridge in New Brunswick at sunset."
          className="w-full h-full object-cover object-center"
          width={1920}
          height={865}
          sizes="100vw"
          priority
          fetchPriority="high"
          referrerPolicy="no-referrer"
        />
        {/* Dark gradient overlay at bottom for readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050D20] via-[#050D20]/70 via-35% to-transparent" />
      </div>

      {/* Overlay content positioned at the bottom */}
      <div className="relative z-10 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 lg:py-12 text-center flex flex-col items-center">
        <h1 className="font-display font-extrabold tracking-tight text-xl sm:text-2xl lg:text-3xl text-white mb-2">
          ROOFING NEW BRUNSWICK, <span className="text-[#45BCFF]">ONE SHEET AT A TIME</span>
        </h1>

        <p className="text-[#C9DDF3] text-sm sm:text-base lg:text-lg leading-relaxed max-w-3xl mx-auto mb-6">
          Premium metal roofing and architectural shingles for homes across Quispamsis, Saint John,
          Hampton and Southern New Brunswick. Straight work, done right.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          <Link
            to="/quote"
            className="btn-quote-glow inline-flex items-center justify-center px-5 py-3 min-h-11 font-display font-extrabold text-sm sm:text-base whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white shadow-md"
          >
            Get a Free Quote
          </Link>

          <a
            href={CONTACT.phoneHref}
            className="btn-call-glow inline-flex items-center justify-center gap-2 px-5 py-3 min-h-11 font-display font-extrabold text-sm sm:text-base whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45BCFF] shadow-md"
          >
            <Phone className="w-4 h-4 text-[#45BCFF] drop-shadow-[0_0_6px_rgba(69,188,255,0.8)] shrink-0" />
            Call Now
          </a>

          <a
            href={CONTACT.emailHref}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-11 rounded-lg border border-white/30 hover:border-[#45BCFF] text-white hover:text-[#BFE3FF] font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors duration-150 bg-black/20 backdrop-blur-xs"
          >
            <Mail className="w-4 h-4 shrink-0 text-[#45BCFF]" />
            Email Paul
          </a>

          <a
            href={CONTACT.facebookHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center px-4 py-3 min-h-11 rounded-lg border border-white/30 hover:border-[#45BCFF] text-white hover:text-[#BFE3FF] font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors duration-150 bg-black/20 backdrop-blur-xs"
          >
            Facebook
          </a>
        </div>
      </div>
    </section>
  );
}

export default Hero;
