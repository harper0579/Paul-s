import { useState } from "react";
import { ShieldCheck, Mail, Facebook, Users, FileText, Send, Inbox, Sparkles, Phone, CheckCircle2 } from "lucide-react";
import { GmailWorkspaceSection } from "./GmailWorkspaceSection";
import { SocialPostStudio } from "./SocialPostStudio";

export function BossQuartersHub() {
  const [activeTab, setActiveTab] = useState<"leads" | "gmail" | "facebook" | "subscribers">("leads");
  const [mockLeads] = useState([
    {
      id: "PR-3X8K9",
      urgency: "emergency" as const,
      name: "Mike Thompson",
      phone: "(506) 555-0199",
      email: "mike.t@example.com",
      town: "Saint John, NB",
      projectType: "Repair / Leak",
      roofType: "Shingles",
      description: "Active leak above master bedroom chimney after heavy rain storm.",
      createdAt: "2026-12-04T14:30:00Z",
    },
    {
      id: "PR-9L2M4",
      urgency: "standard" as const,
      name: "Sarah LeBlanc",
      phone: "(506) 555-7821",
      email: "sarah.l@example.com",
      town: "Quispamsis, NB",
      projectType: "New Roof",
      roofType: "Metal",
      description: "Looking for charcoal standing seam metal roof upgrade for 2,400 sq ft home.",
      createdAt: "2026-12-04T11:15:00Z",
    },
  ]);

  const [subscribers] = useState([
    { id: "NL-1", email: "homeowner1@gmail.com", source: "home-page", createdAt: "2026-12-03" },
    { id: "NL-2", email: "rothesay.resident@outlook.com", source: "blog", createdAt: "2026-12-04" },
  ]);

  return (
    <section className="py-10 lg:py-14 bg-gradient-to-b from-[#EFF5FB] via-[#E4EFFA] to-[#D5E6F5] min-h-[85vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header banner */}
        <div className="rounded-3xl bg-[#081A33] text-white p-6 sm:p-10 shadow-xl mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0E8FE8]/20 text-[#45BCFF] font-display text-xs font-bold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-4 h-4 text-[#45BCFF]" />
              Paul&apos;s Command Center &middot; Secured Owner Access
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
              Boss&apos;s Quarters
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#C3D6EA] max-w-2xl">
              Your full working hub for managing homeowner quote leads, checking Gmail inbox messages, publishing AI Facebook posts, and viewing newsletter signups.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center">
              <p className="text-2xl font-display font-extrabold text-white">{mockLeads.length}</p>
              <p className="text-xs text-[#C3D6EA]">Active Leads</p>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center">
              <p className="text-2xl font-display font-extrabold text-white">{subscribers.length}</p>
              <p className="text-xs text-[#C3D6EA]">Subscribers</p>
            </div>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex flex-wrap items-center gap-2 mb-6 border-b border-[#C3D6EA] pb-4">
          <button
            type="button"
            onClick={() => setActiveTab("leads")}
            className={`px-5 py-2.5 min-h-11 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "leads"
                ? "bg-[#081A33] text-white shadow-sm"
                : "bg-white text-[#081A33] border border-[#C3D6EA] hover:bg-[#EFF5FB]"
            }`}
          >
            <FileText className="w-4 h-4 text-[#0E8FE8]" />
            <span>Quote Leads ({mockLeads.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("gmail")}
            className={`px-5 py-2.5 min-h-11 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "gmail"
                ? "bg-[#081A33] text-white shadow-sm"
                : "bg-white text-[#081A33] border border-[#C3D6EA] hover:bg-[#EFF5FB]"
            }`}
          >
            <Inbox className="w-4 h-4 text-amber-400" />
            <span>Gmail Desk</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("facebook")}
            className={`px-5 py-2.5 min-h-11 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "facebook"
                ? "bg-[#081A33] text-white shadow-sm"
                : "bg-white text-[#081A33] border border-[#C3D6EA] hover:bg-[#EFF5FB]"
            }`}
          >
            <Facebook className="w-4 h-4 text-[#1877F2]" />
            <span>Facebook Studio</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("subscribers")}
            className={`px-5 py-2.5 min-h-11 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "subscribers"
                ? "bg-[#081A33] text-white shadow-sm"
                : "bg-white text-[#081A33] border border-[#C3D6EA] hover:bg-[#EFF5FB]"
            }`}
          >
            <Users className="w-4 h-4 text-emerald-600" />
            <span>Subscribers ({subscribers.length})</span>
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "leads" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#081A33]">
                Incoming Homeowner Quote &amp; Emergency Requests
              </h2>
              <span className="text-xs font-semibold text-[#47617F]">
                Synced with server database
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {mockLeads.map((lead) => (
                <div key={lead.id} className="rounded-2xl border border-[#C3D6EA] bg-white p-6 shadow-sm space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider mb-2 ${
                          lead.urgency === "emergency"
                            ? "bg-red-100 text-red-900 border border-red-200"
                            : "bg-[#EFF5FB] text-[#0B6CB8] border border-[#C3D6EA]"
                        }`}
                      >
                        {lead.urgency === "emergency" ? "🚨 24/7 Emergency Leak" : "Standard Estimate"}
                      </span>
                      <h3 className="font-display text-lg font-bold text-[#081A33]">{lead.name}</h3>
                      <p className="text-xs text-[#47617F]">{lead.town} &middot; Ref: {lead.id}</p>
                    </div>
                    <span className="text-xs text-[#47617F] font-mono">
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#EFF5FB]/60 p-3 rounded-xl">
                    <div>
                      <strong className="text-[#081A33]">Project:</strong> {lead.projectType}
                    </div>
                    <div>
                      <strong className="text-[#081A33]">Roof:</strong> {lead.roofType}
                    </div>
                  </div>

                  <p className="text-sm text-[#2A3D57] bg-white border border-[#C3D6EA]/60 p-3 rounded-xl">
                    &ldquo;{lead.description}&rdquo;
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFF5FB]">
                    <a
                      href={`tel:${lead.phone}`}
                      className="btn-call-glow inline-flex items-center gap-2 px-4 py-2 min-h-10 text-xs font-bold"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#45BCFF]" />
                      Call {lead.phone}
                    </a>
                    <a
                      href={`mailto:${lead.email}?subject=Paul's Roofing Quote Request [${lead.id}]`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-10 rounded-full border border-[#C3D6EA] bg-white hover:bg-[#EFF5FB] text-xs font-semibold text-[#081A33]"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Email Client
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "gmail" && (
          <div className="rounded-2xl border border-[#C3D6EA] bg-white overflow-hidden shadow-sm">
            <GmailWorkspaceSection />
          </div>
        )}

        {activeTab === "facebook" && (
          <div className="rounded-2xl border border-[#C3D6EA] bg-white overflow-hidden shadow-sm">
            <SocialPostStudio />
          </div>
        )}

        {activeTab === "subscribers" && (
          <div className="rounded-2xl border border-[#C3D6EA] bg-white p-6 shadow-sm space-y-4">
            <h2 className="font-display text-xl font-bold text-[#081A33]">
              Seasonal Roofing Newsletter Subscribers
            </h2>
            <p className="text-sm text-[#47617F]">
              Homeowners signed up across Quispamsis, Saint John, and Southern New Brunswick to receive seasonal roofing and ice dam prevention tips.
            </p>
            <div className="divide-y divide-[#EFF5FB] border border-[#C3D6EA] rounded-xl overflow-hidden">
              {subscribers.map((sub) => (
                <div key={sub.id} className="p-4 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-[#081A33]">{sub.email}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[#47617F]">
                    <span>Source: {sub.source}</span>
                    <span className="font-mono">{sub.createdAt}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default BossQuartersHub;
