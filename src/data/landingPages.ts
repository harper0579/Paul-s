export interface LandingPageFaq {
  question: string;
  answer: string;
}

export interface ServiceLandingPage {
  kind: "service";
  slug: string;
  path: string;
  name: string;
  shortLabel: string;
  title: string;
  description: string;
  eyebrow: string;
  intro: string;
  image: string;
  imageAlt: string;
  highlights: string[];
  sections: Array<{ heading: string; body: string }>;
  faqs: LandingPageFaq[];
  quoteProjectType: string;
  quoteRoofType: string;
}

export interface AreaLandingPage {
  kind: "area";
  slug: string;
  path: string;
  town: string;
  title: string;
  description: string;
  eyebrow: string;
  intro: string;
  image: string;
  imageAlt: string;
  highlights: string[];
  sections: Array<{ heading: string; body: string }>;
  faqs: LandingPageFaq[];
}

export const SERVICE_LANDING_PAGES: ServiceLandingPage[] = [
  {
    kind: "service",
    slug: "metal-roofing",
    path: "/services/metal-roofing",
    name: "Metal Roofing",
    shortLabel: "Metal roofing",
    title: "Metal Roofing Built for Southern New Brunswick",
    description:
      "Standing-seam metal roofing for homes across Quispamsis, Rothesay, Saint John, Hampton and Southern New Brunswick. Free inspections and itemized quotes.",
    eyebrow: "Paul's specialty",
    intro:
      "A properly installed metal roof is a long-term system, not just a row of panels. Paul helps you choose the finish, checks the roof structure and flashing, and installs a weather-ready roof for Atlantic Canadian conditions.",
    image: "/images/sunset-house-panels-clean.jpg",
    imageAlt: "New Brunswick home with a charcoal standing-seam metal roof at sunset.",
    highlights: [
      "50+ year expected lifespan",
      "40-year paint warranty on most colours",
      "Lifetime steel material warranty against defects",
      "Designed for snow, wind and freeze-thaw cycles",
    ],
    sections: [
      {
        heading: "Why homeowners choose metal",
        body:
          "Metal roofing is a strong fit for homeowners who plan to stay in their house, want low routine maintenance and prefer a roof that handles snow and coastal weather with confidence. Paul installs premium systems in practical colours ranging from Charcoal and Shiny Black to Hartford Green, Gallery Blue and Galvalume.",
      },
      {
        heading: "A quote that starts with the whole roof",
        body:
          "The panel is only one part of the job. A free inspection looks at the roof deck, valleys, chimneys, wall transitions, venting, drip edge and the places water is most likely to find a path. Your quote explains the recommended system and the work line by line before you decide.",
      },
    ],
    faqs: [
      {
        question: "How long does a metal roof last in New Brunswick?",
        answer:
          "A properly installed metal roof can last 50 years or more. The final life depends on the panel system, coating, fasteners, flashing, ventilation and the quality of the installation.",
      },
      {
        question: "Will a metal roof handle heavy snow and Bay of Fundy wind?",
        answer:
          "The roof is designed as a system for local conditions, including secure fastening, correct flashing and snow-management details where needed. Paul can recommend snow rails over doors, decks and walkways when the roof layout calls for them.",
      },
      {
        question: "Can I see metal colours before requesting a quote?",
        answer:
          "Yes. The main services page includes popular colour samples and links to IKO and BP visualizers for comparing finishes with your home.",
      },
    ],
    quoteProjectType: "Replacement",
    quoteRoofType: "Metal",
  },
  {
    kind: "service",
    slug: "roof-replacement",
    path: "/services/roof-replacement",
    name: "Roof Replacement",
    shortLabel: "Roof replacement",
    title: "Roof Replacement with a Clear, Itemized Plan",
    description:
      "Roof replacement for homes in Quispamsis, Rothesay, Saint John, Hampton and Southern New Brunswick. Compare metal and architectural shingles with a free inspection.",
    eyebrow: "Plan it properly",
    intro:
      "When a roof is at the end of its useful life, a patch can buy time but it cannot make the whole system new. Paul inspects the roof, explains what is actually needed and gives you a clear replacement plan for metal or architectural shingles.",
    image: "/images/roof-5-houses-clean.jpg",
    imageAlt: "Five Southern New Brunswick homes showing different metal roof finishes.",
    highlights: [
      "Free roof inspection before pricing",
      "Metal and architectural shingle options",
      "Plain-language, itemized estimates",
      "Workmanship guarantee on installations",
    ],
    sections: [
      {
        heading: "Know what is under the roof",
        body:
          "A replacement decision depends on more than the visible shingles. Paul checks the roof surface, flashing, valleys, vents, eaves, gutters and attic signs, then explains whether the deck or ventilation needs attention before a new roof goes on.",
      },
      {
        heading: "Metal or shingles — honest advice",
        body:
          "Metal usually makes sense for long-term ownership and low upkeep. Quality architectural shingles can be the better fit for a tighter initial budget or a shorter ownership horizon. Paul installs both, so the recommendation can follow your house and your plans.",
      },
    ],
    faqs: [
      {
        question: "How do I know if I need a full replacement?",
        answer:
          "Widespread granule loss, curling or brittle shingles, repeated leaks, soft decking and an aging roof system are common signs. A free inspection is the reliable way to separate a repairable problem from a roof that is nearing the end.",
      },
      {
        question: "How long does roof replacement take?",
        answer:
          "It depends on the roof size, pitch, layers to remove, deck condition and weather. Paul gives you a realistic work window in the written quote and explains what happens if hidden damage is found.",
      },
      {
        question: "Can I replace my roof before winter?",
        answer:
          "Yes, when conditions are workable and the project is planned early enough. If a roof is leaking in winter, the immediate priority is a safe repair and then a properly scheduled replacement when installation conditions are right.",
      },
    ],
    quoteProjectType: "Replacement",
    quoteRoofType: "Unsure",
  },
  {
    kind: "service",
    slug: "emergency-leak-repair",
    path: "/services/emergency-leak-repair",
    name: "Emergency Leak Repair",
    shortLabel: "Emergency leak repair",
    title: "24/7 Emergency Roof Leak Repair",
    description:
      "Emergency roof leak and storm-damage repair across Quispamsis, Rothesay, Saint John, Hampton and Southern New Brunswick. Call Paul anytime.",
    eyebrow: "Active leak right now?",
    intro:
      "A roof leak can turn a small opening into ceiling, insulation and interior damage quickly. Paul answers emergency calls around the clock, helps you make the area safe and explains the next practical step.",
    image: "/images/winter-emergency-leak.webp",
    imageAlt: "Winter emergency roof leak conditions requiring prompt protection and repair.",
    highlights: [
      "24/7 emergency response",
      "Storm, branch and active-leak calls",
      "Temporary protection while the cause is found",
      "Straight explanation of urgent versus planned work",
    ],
    sections: [
      {
        heading: "What to do before help arrives",
        body:
          "Move belongings away from the drip, place a bucket under the water and keep clear of any bulging ceiling. If safe from the ground, note where the water appears inside and take photos. Never climb onto an icy, wet or storm-damaged roof.",
      },
      {
        heading: "Find the cause, not just the stain",
        body:
          "Water can travel from a chimney, valley, vent, skylight, wall transition or damaged field of roofing before appearing inside. Paul looks for the entry path, protects the home and tells you whether the next step is a focused repair or a larger roof plan.",
      },
    ],
    faqs: [
      {
        question: "Does Paul answer emergency roof calls at night?",
        answer:
          "Yes. Active leaks, storm damage and urgent roof problems can be called in 24/7 at (506) 271-4162.",
      },
      {
        question: "Should I climb onto the roof to find the leak?",
        answer:
          "No. Stay on the ground, move valuables, use a bucket and call. Wet, icy and storm-damaged roofs are dangerous, and the visible ceiling stain may not be directly below the entry point.",
      },
      {
        question: "Can an emergency repair wait until morning?",
        answer:
          "If water is actively entering, call now. A timely temporary protection or repair can prevent much more expensive interior damage while a permanent solution is planned.",
      },
    ],
    quoteProjectType: "Repair / Leak",
    quoteRoofType: "Unsure",
  },
  {
    kind: "service",
    slug: "ice-dam-help",
    path: "/services/ice-dam-help",
    name: "Ice Dam Help",
    shortLabel: "Ice dam help",
    title: "Ice Dam Help for New Brunswick Homes",
    description:
      "Ice dam inspection, prevention and winter roof help for Quispamsis, Rothesay, Saint John, Hampton and Southern New Brunswick homes.",
    eyebrow: "Winter roof protection",
    intro:
      "Ice dams form when heat escapes into the attic, melts snow higher on the roof and sends water back up behind a frozen eave. Paul helps identify the water path now and the insulation, ventilation and roofing details that reduce the problem next winter.",
    image: "/images/winter-ice-dams.webp",
    imageAlt: "Ice dam formation along a New Brunswick roof eave in winter.",
    highlights: [
      "Winter inspection and leak response",
      "Attic, eave and ventilation checks",
      "Ice-and-water protection planning",
      "Snow rails for metal roofs where needed",
    ],
    sections: [
      {
        heading: "The lasting fix is above the ceiling",
        body:
          "Removing visible ice does not correct the heat loss that created it. A proper assessment considers attic air sealing, insulation depth, soffit-to-ridge airflow, eave protection and the roof layout so water has a safer path away from the house.",
      },
      {
        heading: "Do not trade one winter hazard for another",
        body:
          "Never chip at an ice dam from a ladder or climb an icy roof. Call for advice, keep people clear of falling snow and ice, and document interior water from a safe position so the repair can start with useful information.",
      },
    ],
    faqs: [
      {
        question: "What causes an ice dam?",
        answer:
          "Warm air escaping into the attic melts snow on the upper roof. The water runs to the colder eave, freezes and forms a dam that can push water under the roofing.",
      },
      {
        question: "Can ice dams be prevented?",
        answer:
          "Often, yes. The building needs the right combination of attic air sealing, insulation, ventilation and eave protection. The correct fix depends on what the inspection finds.",
      },
      {
        question: "Do snow rails help on metal roofs?",
        answer:
          "They can. Snow rails hold snow over doors, decks and walkways so it does not release in one slide. Paul can recommend them based on the roof slope and the areas below it.",
      },
    ],
    quoteProjectType: "Inspection",
    quoteRoofType: "Unsure",
  },
];

export const AREA_LANDING_PAGES: AreaLandingPage[] = [
  {
    kind: "area",
    slug: "quispamsis",
    path: "/areas/quispamsis",
    town: "Quispamsis",
    title: "Roofing in Quispamsis, NB",
    description:
      "Metal roofing, roof replacement, shingles, repairs and free inspections in Quispamsis, New Brunswick from Paul's Roofing.",
    eyebrow: "Paul's home base",
    intro:
      "Paul's Roofing is based in Quispamsis and works with homeowners throughout the Kennebecasis Valley on metal roofs, architectural shingles, repairs and winter roof problems.",
    image: "/images/aerial-neighbourhood-clean.jpg",
    imageAlt: "Southern New Brunswick neighbourhood homes served from Quispamsis.",
    highlights: ["Local Quispamsis inspections", "Metal and shingle replacements", "Ice dam and winter help", "Free itemized quotes"],
    sections: [
      { heading: "Roofing for Quispamsis neighbourhoods", body: "Subdivision roofs often age in waves, which makes early inspection useful. Paul can help you compare a targeted repair with a full replacement and choose a roof system that fits the home, the budget and the weather exposure." },
      { heading: "A nearby roofing contractor you can call", body: "Whether you are planning a metal upgrade, replacing aging shingles or dealing with a leak, the process starts with a straightforward inspection and a written explanation of what the roof needs." },
    ],
    faqs: [
      { question: "Does Paul's Roofing serve all of Quispamsis?", answer: "Yes. Paul's Roofing is based in Quispamsis and serves homes throughout the town and surrounding Kennebecasis Valley." },
      { question: "Can I get a free roofing quote in Quispamsis?", answer: "Yes. Request a free inspection and itemized quote online or call (506) 271-4162." },
    ],
  },
  {
    kind: "area",
    slug: "rothesay",
    path: "/areas/rothesay",
    town: "Rothesay",
    title: "Roofing in Rothesay, NB",
    description:
      "Metal roofing, roof replacement, flashing, chimney repair and free inspections in Rothesay, New Brunswick from Paul's Roofing.",
    eyebrow: "Kennebecasis Valley roofing",
    intro:
      "Rothesay homes often bring larger roof lines, steeper slopes, valleys and chimney details. Paul's Roofing provides careful inspections and clear options for repairs, shingles and metal roofing.",
    image: "/images/street-houses-clean.jpg",
    imageAlt: "Rothesay-area homes with varied roof shapes and metal finishes.",
    highlights: ["Steep-slope roof experience", "Chimney and valley flashing", "Metal and shingle options", "Free itemized estimates"],
    sections: [
      { heading: "Details matter on complex roofs", body: "Large or steep roofs have more transitions where water can enter: chimneys, valleys, walls, skylights and roof-to-roof intersections. An inspection looks at the whole system rather than pricing only the visible field of shingles." },
      { heading: "Plan before a small issue grows", body: "If you see staining, loose flashing, missing shingles or granules in the gutters, a timely inspection can clarify whether the next step is a focused repair or a replacement plan." },
    ],
    faqs: [
      { question: "Does Paul repair chimney flashing in Rothesay?", answer: "Yes. Chimney flashing, step and counter-flashing, roof vents and skylight leaks are part of the repair work." },
      { question: "Does Paul install metal roofs in Rothesay?", answer: "Yes. Paul installs premium metal roofing as well as architectural shingles across Rothesay and Southern New Brunswick." },
    ],
  },
  {
    kind: "area",
    slug: "saint-john",
    path: "/areas/saint-john",
    town: "Saint John",
    title: "Roofing in Saint John, NB",
    description:
      "Roof replacement, metal roofing, storm repairs and emergency leak service in Saint John, New Brunswick from Paul's Roofing.",
    eyebrow: "City and coastal service",
    intro:
      "From older city housing stock to exposed coastal roofs, Saint John homes see wind, salt air, freeze-thaw cycles and storm wear. Paul's Roofing helps homeowners protect the roof system before a small failure becomes interior damage.",
    image: "/images/about-saint-john-harbour.jpg",
    imageAlt: "Saint John harbour and surrounding homes in Southern New Brunswick.",
    highlights: ["Storm and wind repairs", "Emergency leak response", "Roof replacements", "Coastal weather considerations"],
    sections: [
      { heading: "Built for Saint John weather", body: "Roof choices and details matter in a city exposed to wind, salt air and rapid weather changes. Paul can explain the trade-offs between architectural shingles and metal roofing, then focus on flashing, fastening, ventilation and water management." },
      { heading: "Emergency help when water is coming in", body: "For an active leak, move belongings away from the drip, keep clear of a damaged roof and call 24/7. Paul will explain what can be protected immediately and what should be planned next." },
    ],
    faqs: [
      { question: "Does Paul's Roofing serve Saint John city and surrounding areas?", answer: "Yes. Paul serves Saint John and communities across Southern New Brunswick with free inspections, repairs and roof replacements." },
      { question: "Can I call Paul's Roofing for storm damage in Saint John?", answer: "Yes. Storm damage and active leaks can be called in 24/7 at (506) 271-4162." },
    ],
  },
  {
    kind: "area",
    slug: "hampton",
    path: "/areas/hampton",
    town: "Hampton",
    title: "Roofing in Hampton, NB",
    description:
      "Metal roofing, architectural shingles, roof replacement and inspections in Hampton, New Brunswick from Paul's Roofing.",
    eyebrow: "Kennebecasis Valley and valley homes",
    intro:
      "Paul's Roofing works on Hampton farmhouses, newer builds and rural homes with practical advice about metal, shingles, ventilation, snow and roof maintenance.",
    image: "/images/blue-coastal-house-clean.jpg",
    imageAlt: "New Brunswick home with a durable metal roof and surrounding trees.",
    highlights: ["Metal roofing for valley homes", "Architectural shingles", "Snow and ice protection", "Free roof inspections"],
    sections: [
      { heading: "A roof that fits the house", body: "Hampton homes vary from older farmhouses to newer builds, so a good recommendation starts with the actual roof: pitch, sun and shade, attic ventilation, snow movement, flashing and the condition of the deck." },
      { heading: "Straight advice on metal versus shingles", body: "Metal is a strong long-term option with low upkeep. Architectural shingles can offer a lower initial cost and a broad range of styles. Paul installs both and explains the difference without steering you toward one material." },
    ],
    faqs: [
      { question: "Does Paul install metal roofs in Hampton?", answer: "Yes. Metal roofing is one of Paul's specialties, alongside architectural shingle installation and roof repairs." },
      { question: "Can I request an inspection before replacing my Hampton roof?", answer: "Yes. Start with a free inspection and receive a clear, itemized quote before deciding on the work." },
    ],
  },
  {
    kind: "area",
    slug: "sussex",
    path: "/areas/sussex",
    town: "Sussex",
    title: "Roofing in Sussex, NB",
    description:
      "Roof replacement, metal roofing, ice dam help and inspections in Sussex, New Brunswick from Paul's Roofing.",
    eyebrow: "Valley snow country",
    intro:
      "Sussex roofs see snow, freeze-thaw cycles and seasonal weather that make ventilation, eave protection and honest deck checks especially important. Paul's Roofing provides repairs, replacements and winter roof guidance.",
    image: "/images/winter-bridge.jpg",
    imageAlt: "Winter landscape in Southern New Brunswick served by Paul's Roofing.",
    highlights: ["Snow and ice dam planning", "Metal and shingle replacements", "Ventilation checks", "Itemized free estimates"],
    sections: [
      { heading: "Prepare for snow before it becomes a leak", body: "A roof that looks fine from the driveway can still have weak flashing, poor attic airflow or vulnerable eaves. An inspection helps identify the details that matter before a heavy snow and freeze-thaw cycle tests them." },
      { heading: "Plan the right repair or replacement", body: "Paul explains what is urgent, what can wait and what a full replacement would involve. You receive an itemized quote for the work so you can make a decision without guessing from a flat online price." },
    ],
    faqs: [
      { question: "Does Paul help with ice dams in Sussex?", answer: "Yes. Ice dam help includes winter inspections and advice about attic airflow, insulation, eave protection and safe next steps." },
      { question: "Does Paul install both metal and shingles in Sussex?", answer: "Yes. Paul installs premium metal roofing and architectural shingles across Sussex and Southern New Brunswick." },
    ],
  },
];

export const ALL_LANDING_PAGES = [...SERVICE_LANDING_PAGES, ...AREA_LANDING_PAGES] as const;
