import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Mail,
  Facebook,
  Users,
  FileText,
  Inbox,
  Phone,
  CheckCircle2,
  RefreshCw,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
  Download,
  Globe,
  StickyNote,
  Plus,
  Search,
  X,
  Send,
  MessageSquare,
  Lock,
  KeyRound,
} from "lucide-react";
import { useBossAuth } from "../context/BossAuthContext";
import { GmailWorkspaceSection, type GmailDraftPrefill } from "./GmailWorkspaceSection";
import { SocialPostStudio } from "./SocialPostStudio";

type LeadStatus = "new" | "contacted" | "quoted" | "archived";

interface QuoteLead {
  id: string;
  urgency: "standard" | "emergency";
  projectType: string;
  roofType: string;
  roofAge?: string;
  roofSize?: string;
  bestTimeToCall?: string;
  description: string;
  name: string;
  phone: string;
  email: string;
  town: string;
  emailDispatched: boolean;
  photosCount?: number;
  createdAt: string;
  status?: LeadStatus;
  notes?: string;
}

interface Subscriber {
  id: string;
  email: string;
  source: string;
  createdAt: string;
}

const LEAD_FILTERS: Array<{ id: "all" | "emergency" | LeadStatus; label: string }> = [
  { id: "all", label: "All Leads" },
  { id: "emergency", label: "Emergency" },
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "quoted", label: "Quoted" },
  { id: "archived", label: "Archived" },
];

export function BossQuartersHub() {
  const [activeTab, setActiveTab] = useState<"leads" | "gmail" | "facebook" | "subscribers">("leads");
  const [leads, setLeads] = useState<QuoteLead[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [leadFilter, setLeadFilter] = useState<"all" | "emergency" | LeadStatus>("all");
  const [leadSearch, setLeadSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);
  const [copiedAllEmails, setCopiedAllEmails] = useState(false);
  const [gmailPrefill, setGmailPrefill] = useState<GmailDraftPrefill | null>(null);

  const { bossFetch, logout, changePassword, envConfigured } = useBossAuth();

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualUrgency, setManualUrgency] = useState<"standard" | "emergency">("standard");
  const [manualProjectType, setManualProjectType] = useState("Replacement");
  const [manualRoofType, setManualRoofType] = useState("Metal");
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [manualTown, setManualTown] = useState("");
  const [manualDesc, setManualDesc] = useState("");
  const [manualSaving, setManualSaving] = useState(false);
  const [manualError, setManualError] = useState("");

  const loadHubData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMsg("");

    try {
      const [quotesRes, newsletterRes] = await Promise.all([
        bossFetch("/api/quotes"),
        bossFetch("/api/newsletter"),
      ]);

      if (quotesRes.ok) {
        const qData = await quotesRes.json();
        if (qData.ok && Array.isArray(qData.quotes)) {
          setLeads(qData.quotes);
          const initialNotes: Record<string, string> = {};
          for (const q of qData.quotes as QuoteLead[]) {
            initialNotes[q.id] = q.notes || "";
          }
          setNotesDrafts(initialNotes);
        }
      }

      if (newsletterRes.ok) {
        const nData = await newsletterRes.json();
        if (nData.ok && Array.isArray(nData.subscribers)) {
          setSubscribers(nData.subscribers);
        }
      }
    } catch {
      setErrorMsg("Unable to load live server records right now.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [bossFetch]);

  useEffect(() => {
    loadHubData(false);
  }, [loadHubData]);

  async function handleStatusChange(id: string, status: LeadStatus) {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
    try {
      await bossFetch(`/api/quotes/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
    } catch {
      loadHubData(true);
    }
  }

  async function handleSaveNotes(id: string) {
    const notes = notesDrafts[id] ?? "";
    setSavingNoteId(id);
    try {
      const res = await bossFetch(`/api/quotes/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      if (res.ok) {
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, notes } : l)));
        setSavedNoteId(id);
        setTimeout(() => setSavedNoteId((curr) => (curr === id ? null : curr)), 2500);
      }
    } finally {
      setSavingNoteId(null);
    }
  }

  async function handleDeleteLead(id: string) {
    setLeads((prev) => prev.filter((l) => l.id !== id));
    try {
      await bossFetch(`/api/quotes/${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch {
      loadHubData(true);
    }
  }

  async function handleDeleteSubscriber(id: string) {
    setSubscribers((prev) => prev.filter((s) => s.id !== id));
    try {
      await bossFetch(`/api/newsletter/${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch {
      loadHubData(true);
    }
  }

  function handleCopyLead(lead: QuoteLead) {
    const summary = [
      `Ref: ${lead.id}`,
      `Name: ${lead.name}`,
      `Phone: ${lead.phone}`,
      `Email: ${lead.email || "Not provided"}`,
      `Town: ${lead.town || "Not provided"}`,
      `Project: ${lead.projectType} (${lead.roofType})`,
      lead.description ? `Customer Details: ${lead.description}` : "",
      lead.notes ? `Paul's Notes: ${lead.notes}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    navigator.clipboard.writeText(summary);
    setCopiedId(lead.id);
    setTimeout(() => setCopiedId(null), 2500);
  }

  function handleCopyAllEmails() {
    const list = subscribers.map((s) => s.email).join(", ");
    if (!list) return;
    navigator.clipboard.writeText(list);
    setCopiedAllEmails(true);
    setTimeout(() => setCopiedAllEmails(false), 2500);
  }

  function handleDownloadSubscribersCsv() {
    if (subscribers.length === 0) return;
    const rows = [
      ["ID", "Email", "Source", "Subscribed At"],
      ...subscribers.map((s) => [s.id, s.email, s.source, s.createdAt]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pauls-roofing-subscribers.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleDownloadLeadsCsv() {
    if (leads.length === 0) return;
    const rows = [
      ["ID", "Status", "Urgency", "Name", "Phone", "Email", "Town", "Project", "Roof", "Details", "Paul's Notes", "Created At"],
      ...leads.map((l) => [
        l.id,
        l.status || "new",
        l.urgency,
        l.name,
        l.phone,
        l.email || "",
        l.town || "",
        l.projectType,
        l.roofType,
        l.description || "",
        l.notes || "",
        l.createdAt,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pauls-roofing-leads.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleReplyInGmail(lead: QuoteLead) {
    setGmailPrefill({
      to: lead.email || "",
      subject: `Re: Your ${lead.projectType} Quote Request [${lead.id}] — Paul's Roofing`,
      body: `Hi ${lead.name},\n\nThanks for reaching out to Paul's Roofing regarding your ${lead.projectType.toLowerCase()} (${lead.roofType}) in ${lead.town || "your area"}.\n\nI'd be happy to come take a look and put together a clear, no-pressure estimate for you. What day this week works best?\n\nBest regards,\nPaul Carey\nPaul's Roofing\n(506) 271-4162`,
      nonce: Date.now(),
    });
    setActiveTab("gmail");
  }

  async function handleLogManualLead(e: React.FormEvent) {
    e.preventDefault();
    setManualError("");
    if (!manualName.trim() || !manualPhone.trim()) {
      setManualError("Name and phone number are required.");
      return;
    }

    setManualSaving(true);
    try {
      const res = await bossFetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          urgency: manualUrgency,
          projectType: manualProjectType,
          roofType: manualRoofType,
          name: manualName.trim(),
          phone: manualPhone.trim(),
          email: manualEmail.trim(),
          town: manualTown.trim(),
          description: manualDesc.trim(),
          skipEmail: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setManualError(data.error || "Could not save phone lead.");
        return;
      }
      if (data.quote) {
        setLeads((prev) => [data.quote as QuoteLead, ...prev]);
        setNotesDrafts((prev) => ({ ...prev, [data.quote.id]: data.quote.notes || "" }));
      } else {
        await loadHubData(true);
      }
      setManualModalOpen(false);
      setManualUrgency("standard");
      setManualProjectType("Replacement");
      setManualRoofType("Metal");
      setManualName("");
      setManualPhone("");
      setManualEmail("");
      setManualTown("");
      setManualDesc("");
    } catch {
      setManualError("Network error saving phone lead.");
    } finally {
      setManualSaving(false);
    }
  }

  const filteredLeads = useMemo(() => {
    const query = leadSearch.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesTab =
        leadFilter === "all"
          ? (lead.status || "new") !== "archived"
          : leadFilter === "emergency"
          ? lead.urgency === "emergency" && (lead.status || "new") !== "archived"
          : (lead.status || "new") === leadFilter;

      if (!matchesTab) return false;
      if (!query) return true;

      return [lead.name, lead.town, lead.phone, lead.email, lead.id, lead.description]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(query));
    });
  }, [leads, leadFilter, leadSearch]);

  const filterCounts = useMemo(() => {
    const counts: Record<"all" | "emergency" | LeadStatus, number> = {
      all: 0,
      emergency: 0,
      new: 0,
      contacted: 0,
      quoted: 0,
      archived: 0,
    };
    for (const lead of leads) {
      const st: LeadStatus = lead.status || "new";
      counts[st] += 1;
      if (st !== "archived") {
        counts.all += 1;
        if (lead.urgency === "emergency") {
          counts.emergency += 1;
        }
      }
    }
    return counts;
  }, [leads]);

  const activeLeadsCount = filterCounts.all;

  return (
    <section className="py-10 lg:py-14 bg-gradient-to-b from-[#EFF5FB] via-[#E4EFFA] to-[#D5E6F5] min-h-[85vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header banner */}
        <div className="rounded-3xl bg-[#081A33] text-white p-6 sm:p-10 shadow-xl mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0E8FE8]/20 text-[#45BCFF] font-display text-xs font-bold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-4 h-4 text-[#45BCFF]" />
              Paul&apos;s Command Center
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Boss&apos;s Quarters
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#C3D6EA] max-w-2xl">
              Manage homeowner quote requests, check your Gmail desk, schedule and publish AI Facebook posts, and export newsletter subscribers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center min-w-[96px]">
              <p className="text-2xl font-display font-extrabold text-white tabular-nums">
                {activeLeadsCount}
              </p>
              <p className="text-xs text-[#C3D6EA]">Active Leads</p>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-center min-w-[96px]">
              <p className="text-2xl font-display font-extrabold text-white tabular-nums">
                {subscribers.length}
              </p>
              <p className="text-xs text-[#C3D6EA]">Subscribers</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => loadHubData(true)}
                disabled={refreshing}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                Refresh
              </button>
              <Link
                to="/sitemap"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-[#C3D6EA] hover:text-white transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-[#45BCFF]" />
                SEO Sitemap
              </Link>
              {!envConfigured && (
                <button
                  type="button"
                  onClick={() => {
                    setPasswordError("");
                    setPasswordSuccess("");
                    setCurrentPassword("");
                    setNewPassword("");
                    setConfirmNewPassword("");
                    setPasswordModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-[#C3D6EA] hover:text-white cursor-pointer transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#45BCFF]" />
                  Password
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-red-500/30 border border-white/20 text-xs font-bold text-white cursor-pointer transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-[#45BCFF]" />
                Lock
              </button>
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
            <span>Quote Leads ({activeLeadsCount})</span>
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

        {errorMsg && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900">
            {errorMsg}
          </div>
        )}

        {/* Tab Content */}
        {activeTab === "leads" && (
          <div className="space-y-5">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-[#081A33]">
                  Incoming Homeowner Quote &amp; Emergency Requests
                </h2>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {leads.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDownloadLeadsCsv}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-10 rounded-xl border border-[#C3D6EA] bg-white hover:bg-[#EFF5FB] text-[#081A33] text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[#0B6CB8]" />
                      <span>Export CSV</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setManualError("");
                      setManualModalOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-10 rounded-xl bg-[#0B6CB8] hover:bg-[#085A9C] text-white text-xs font-bold shadow-sm cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Log Phone Lead</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#47617F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    placeholder="Search name, town, phone, or ref ID..."
                    aria-label="Search leads"
                    className="w-full rounded-xl border border-[#C3D6EA] bg-white pl-9 pr-3 py-2 text-xs text-[#081A33] placeholder-[#647D99] focus:outline-none focus:border-[#0B6CB8]"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter leads">
                  {LEAD_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setLeadFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        leadFilter === f.id
                          ? "bg-[#0B6CB8] text-white border-[#0B6CB8]"
                          : "bg-white text-[#2A3D57] border-[#C3D6EA] hover:border-[#0B6CB8]"
                      }`}
                    >
                      {f.label} ({filterCounts[f.id]})
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-[#C3D6EA] bg-white p-10 text-center text-sm text-[#47617F]">
                Loading quote requests...
              </div>
            ) : filteredLeads.length === 0 ? (
              <div className="rounded-2xl border border-[#C3D6EA] bg-white p-10 text-center text-sm text-[#47617F]">
                No quote requests match this filter yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredLeads.map((lead) => {
                  const currentStatus = lead.status || "new";
                  const draftNote = notesDrafts[lead.id] ?? lead.notes ?? "";
                  const noteDirty = draftNote !== (lead.notes ?? "");

                  return (
                    <div
                      key={lead.id}
                      className="rounded-2xl border border-[#C3D6EA] bg-white p-6 shadow-sm space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                                  lead.urgency === "emergency"
                                    ? "bg-red-100 text-red-900 border border-red-200"
                                    : "bg-[#EFF5FB] text-[#0B6CB8] border border-[#C3D6EA]"
                                }`}
                              >
                                {lead.urgency === "emergency" && (
                                  <AlertTriangle className="w-3 h-3 text-red-700" />
                                )}
                                {lead.urgency === "emergency" ? "24/7 Emergency" : "Standard Estimate"}
                              </span>
                              <span className="text-[11px] font-mono text-[#47617F] bg-[#EFF5FB]/60 px-2 py-0.5 rounded">
                                {lead.id}
                              </span>
                            </div>
                            <h3 className="font-display text-lg font-bold text-[#081A33]">
                              {lead.name}
                            </h3>
                            <p className="text-xs text-[#47617F]">
                              {lead.town || "Town not specified"} &middot;{" "}
                              {new Date(lead.createdAt).toLocaleString()}
                            </p>
                          </div>

                          <select
                            aria-label={`Status for ${lead.name}`}
                            value={currentStatus}
                            onChange={(e) => handleStatusChange(lead.id, e.target.value as LeadStatus)}
                            className="rounded-lg border border-[#C3D6EA] bg-[#EFF5FB] px-2.5 py-1.5 text-xs font-bold text-[#081A33] focus:outline-none focus:border-[#0B6CB8] cursor-pointer"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="quoted">Quoted</option>
                            <option value="archived">Archived</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs bg-[#EFF5FB]/60 p-3 rounded-xl">
                          <div>
                            <strong className="text-[#081A33]">Project:</strong> {lead.projectType}
                          </div>
                          <div>
                            <strong className="text-[#081A33]">Roof:</strong> {lead.roofType}
                          </div>
                          {lead.roofAge && (
                            <div>
                              <strong className="text-[#081A33]">Age:</strong> {lead.roofAge}
                            </div>
                          )}
                          {lead.roofSize && (
                            <div>
                              <strong className="text-[#081A33]">Size:</strong> {lead.roofSize}
                            </div>
                          )}
                          {lead.bestTimeToCall && (
                            <div>
                              <strong className="text-[#081A33]">Best time:</strong>{" "}
                              {lead.bestTimeToCall}
                            </div>
                          )}
                          {Boolean(lead.photosCount) && (
                            <div>
                              <strong className="text-[#081A33]">Photos:</strong>{" "}
                              {lead.photosCount} attached
                            </div>
                          )}
                        </div>

                        <p className="text-sm text-[#2A3D57] bg-white border border-[#C3D6EA]/60 p-3 rounded-xl">
                          {lead.description
                            ? `“${lead.description}”`
                            : "No additional notes provided."}
                        </p>

                        {/* Paul's Internal Notes */}
                        <div className="space-y-1.5">
                          <label
                            htmlFor={`notes-${lead.id}`}
                            className="flex items-center justify-between text-xs font-bold text-[#081A33]"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <StickyNote className="w-3.5 h-3.5 text-[#0B6CB8]" />
                              Job / Estimate Notes
                            </span>
                            {savedNoteId === lead.id && (
                              <span className="text-emerald-700 font-semibold">Saved</span>
                            )}
                          </label>
                          <div className="flex gap-2">
                            <input
                              id={`notes-${lead.id}`}
                              type="text"
                              value={draftNote}
                              onChange={(e) =>
                                setNotesDrafts((prev) => ({
                                  ...prev,
                                  [lead.id]: e.target.value,
                                }))
                              }
                              placeholder="Measurements, quote price, follow-up date..."
                              className="flex-1 rounded-lg border border-[#C3D6EA] bg-[#EFF5FB]/30 px-3 py-1.5 text-xs text-[#081A33] placeholder-[#647D99] focus:outline-none focus:border-[#0B6CB8]"
                            />
                            {noteDirty && (
                              <button
                                type="button"
                                disabled={savingNoteId === lead.id}
                                onClick={() => handleSaveNotes(lead.id)}
                                className="px-3 py-1.5 rounded-lg bg-[#081A33] hover:bg-[#0B6CB8] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                {savingNoteId === lead.id ? "Saving..." : "Save"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFF5FB]">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`tel:${lead.phone}`}
                            className="btn-call-glow inline-flex items-center gap-2 px-4 py-2 min-h-10 text-xs font-bold"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#45BCFF]" />
                            {lead.phone}
                          </a>
                          <a
                            href={`sms:${lead.phone}`}
                            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 rounded-full border border-[#C3D6EA] bg-white hover:bg-[#EFF5FB] text-xs font-semibold text-[#081A33]"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#0B6CB8]" />
                            Text
                          </a>
                          {lead.email && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleReplyInGmail(lead)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 rounded-full border border-[#0B6CB8]/40 bg-[#EFF5FB] hover:bg-[#E1EFFC] text-xs font-bold text-[#081A33] cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5 text-[#0B6CB8]" />
                                Reply in Gmail
                              </button>
                              <a
                                href={`mailto:${lead.email}?subject=${encodeURIComponent(
                                  `Paul's Roofing Quote Request [${lead.id}]`
                                )}`}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 rounded-full border border-[#C3D6EA] bg-white hover:bg-[#EFF5FB] text-xs font-semibold text-[#081A33]"
                              >
                                <Mail className="w-3.5 h-3.5" />
                                Mail App
                              </a>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopyLead(lead)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 rounded-full border border-[#C3D6EA] bg-white hover:bg-[#EFF5FB] text-xs font-semibold text-[#081A33] cursor-pointer"
                          >
                            {copiedId === lead.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            {copiedId === lead.id ? "Copied" : "Copy"}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteLead(lead.id)}
                          aria-label={`Delete request ${lead.id}`}
                          className="p-2 rounded-lg text-[#47617F] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "gmail" && (
          <div className="rounded-2xl border border-[#C3D6EA] bg-white overflow-hidden shadow-sm">
            <GmailWorkspaceSection embedded prefillDraft={gmailPrefill} />
          </div>
        )}

        {activeTab === "facebook" && (
          <div className="rounded-2xl border border-[#C3D6EA] bg-white overflow-hidden shadow-sm">
            <SocialPostStudio embedded />
          </div>
        )}

        {activeTab === "subscribers" && (
          <div className="rounded-2xl border border-[#C3D6EA] bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#081A33]">
                  Seasonal Roofing Newsletter Subscribers
                </h2>
                <p className="text-sm text-[#47617F]">
                  Homeowners signed up across Quispamsis, Saint John, and Southern New Brunswick.
                </p>
              </div>
              {subscribers.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyAllEmails}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 rounded-lg border border-[#C3D6EA] bg-white hover:bg-[#EFF5FB] text-xs font-bold text-[#081A33] cursor-pointer"
                  >
                    {copiedAllEmails ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#0B6CB8]" />
                    )}
                    {copiedAllEmails ? "Copied All Emails" : "Copy Email List"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSubscribersCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 rounded-lg bg-[#081A33] hover:bg-[#0B6CB8] text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#45BCFF]" />
                    Export CSV
                  </button>
                </div>
              )}
            </div>

            {subscribers.length === 0 ? (
              <p className="text-sm text-[#47617F] py-6 text-center">
                No newsletter subscribers saved yet.
              </p>
            ) : (
              <div className="divide-y divide-[#EFF5FB] border border-[#C3D6EA] rounded-xl overflow-hidden">
                {subscribers.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <a
                        href={`mailto:${sub.email}`}
                        className="font-semibold text-[#081A33] hover:text-[#0B6CB8] hover:underline"
                      >
                        {sub.email}
                      </a>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-[#47617F]">
                      <span>Source: {sub.source}</span>
                      <span className="font-mono">
                        {new Date(sub.createdAt).toLocaleDateString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubscriber(sub.id)}
                        aria-label={`Remove ${sub.email}`}
                        className="p-1.5 rounded-lg text-[#47617F] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {manualModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logPhoneLeadTitle"
          className="fixed inset-0 z-50 bg-[#050D20]/80 flex items-center justify-center p-4"
        >
          <div className="bg-white w-full max-w-lg rounded-2xl border border-[#C3D6EA] p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <h3 id="logPhoneLeadTitle" className="font-display text-lg font-bold text-[#081A33]">
                Log Phone or Walk-In Lead
              </h3>
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#47617F] hover:bg-[#EFF5FB] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleLogManualLead} className="space-y-3.5 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setManualUrgency("standard")}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                    manualUrgency === "standard"
                      ? "bg-[#081A33] text-white border-[#081A33]"
                      : "bg-[#EFF5FB] text-[#081A33] border-[#C3D6EA]"
                  }`}
                >
                  Standard Estimate
                </button>
                <button
                  type="button"
                  onClick={() => setManualUrgency("emergency")}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                    manualUrgency === "emergency"
                      ? "bg-red-700 text-white border-red-700"
                      : "bg-red-50 text-red-900 border-red-200"
                  }`}
                >
                  24/7 Emergency
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mName" className="block text-xs font-bold text-[#081A33] mb-1">
                    Customer Name *
                  </label>
                  <input
                    id="mName"
                    type="text"
                    required
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="John Smith"
                    className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/40 px-3 py-2 text-xs text-[#081A33] focus:outline-none focus:border-[#0B6CB8]"
                  />
                </div>
                <div>
                  <label htmlFor="mPhone" className="block text-xs font-bold text-[#081A33] mb-1">
                    Phone *
                  </label>
                  <input
                    id="mPhone"
                    type="tel"
                    required
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    placeholder="(506) 555-0199"
                    className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/40 px-3 py-2 text-xs text-[#081A33] focus:outline-none focus:border-[#0B6CB8]"
                  />
                </div>
                <div>
                  <label htmlFor="mTown" className="block text-xs font-bold text-[#081A33] mb-1">
                    Town / Address
                  </label>
                  <input
                    id="mTown"
                    type="text"
                    value={manualTown}
                    onChange={(e) => setManualTown(e.target.value)}
                    placeholder="Quispamsis, NB"
                    className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/40 px-3 py-2 text-xs text-[#081A33] focus:outline-none focus:border-[#0B6CB8]"
                  />
                </div>
                <div>
                  <label htmlFor="mEmail" className="block text-xs font-bold text-[#081A33] mb-1">
                    Email (optional)
                  </label>
                  <input
                    id="mEmail"
                    type="email"
                    value={manualEmail}
                    onChange={(e) => setManualEmail(e.target.value)}
                    placeholder="homeowner@example.com"
                    className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/40 px-3 py-2 text-xs text-[#081A33] focus:outline-none focus:border-[#0B6CB8]"
                  />
                </div>
                <div>
                  <label htmlFor="mProject" className="block text-xs font-bold text-[#081A33] mb-1">
                    Project Type
                  </label>
                  <select
                    id="mProject"
                    value={manualProjectType}
                    onChange={(e) => setManualProjectType(e.target.value)}
                    className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/40 px-3 py-2 text-xs text-[#081A33] focus:outline-none focus:border-[#0B6CB8]"
                  >
                    <option value="New Roof">New Roof</option>
                    <option value="Replacement">Replacement</option>
                    <option value="Repair / Leak">Repair / Leak</option>
                    <option value="Inspection">Inspection</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="mRoof" className="block text-xs font-bold text-[#081A33] mb-1">
                    Roof Type
                  </label>
                  <select
                    id="mRoof"
                    value={manualRoofType}
                    onChange={(e) => setManualRoofType(e.target.value)}
                    className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/40 px-3 py-2 text-xs text-[#081A33] focus:outline-none focus:border-[#0B6CB8]"
                  >
                    <option value="Metal">Metal</option>
                    <option value="Shingles">Shingles</option>
                    <option value="Unsure">Unsure</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="mDesc" className="block text-xs font-bold text-[#081A33] mb-1">
                  Call Notes / Job Details
                </label>
                <textarea
                  id="mDesc"
                  rows={3}
                  value={manualDesc}
                  onChange={(e) => setManualDesc(e.target.value)}
                  placeholder="Called about wind damage on south slope..."
                  className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/40 px-3 py-2 text-xs text-[#081A33] focus:outline-none focus:border-[#0B6CB8]"
                />
              </div>

              {manualError && (
                <p className="text-xs font-bold text-red-700" role="alert">
                  {manualError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={manualSaving}
                  onClick={() => setManualModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#C3D6EA] text-xs font-bold text-[#081A33] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={manualSaving}
                  className="px-5 py-2 rounded-xl bg-[#0B6CB8] hover:bg-[#085A9C] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {manualSaving ? "Saving..." : "Save Phone Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {passwordModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="changePasswordTitle"
          className="fixed inset-0 z-50 bg-[#050D20]/80 flex items-center justify-center p-4"
        >
          <div className="bg-white w-full max-w-md rounded-2xl border border-[#C3D6EA] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 id="changePasswordTitle" className="font-display text-lg font-bold text-[#081A33]">
                Change Boss&apos;s Quarters Password
              </h3>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                aria-label="Close password modal"
                className="p-1.5 rounded-lg text-[#47617F] hover:bg-[#EFF5FB] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setPasswordError("");
                setPasswordSuccess("");
                if (newPassword.length < 6) {
                  setPasswordError("New password must be at least 6 characters.");
                  return;
                }
                if (newPassword !== confirmNewPassword) {
                  setPasswordError("New passwords do not match.");
                  return;
                }
                setPasswordSaving(true);
                try {
                  const res = await changePassword(currentPassword, newPassword, confirmNewPassword);
                  if (!res.ok) {
                    setPasswordError(res.error || "Could not update password.");
                    return;
                  }
                  setPasswordSuccess("Password updated.");
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmNewPassword("");
                } finally {
                  setPasswordSaving(false);
                }
              }}
              className="space-y-3 text-sm"
            >
              <div>
                <label htmlFor="bossCurrPass" className="block text-xs font-bold text-[#081A33] mb-1">
                  Current Password
                </label>
                <input
                  id="bossCurrPass"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/40 px-3 py-2 text-xs text-[#081A33] focus:outline-none focus:border-[#0B6CB8]"
                />
              </div>
              <div>
                <label htmlFor="bossNewPass" className="block text-xs font-bold text-[#081A33] mb-1">
                  New Password
                </label>
                <input
                  id="bossNewPass"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/40 px-3 py-2 text-xs text-[#081A33] focus:outline-none focus:border-[#0B6CB8]"
                />
              </div>
              <div>
                <label htmlFor="bossConfirmNewPass" className="block text-xs font-bold text-[#081A33] mb-1">
                  Confirm New Password
                </label>
                <input
                  id="bossConfirmNewPass"
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/40 px-3 py-2 text-xs text-[#081A33] focus:outline-none focus:border-[#0B6CB8]"
                />
              </div>

              {passwordError && (
                <p className="text-xs font-bold text-red-700" role="alert">
                  {passwordError}
                </p>
              )}
              {passwordSuccess && (
                <p className="text-xs font-bold text-emerald-700" role="status">
                  {passwordSuccess}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={passwordSaving}
                  onClick={() => setPasswordModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#C3D6EA] text-xs font-bold text-[#081A33] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="px-5 py-2 rounded-xl bg-[#0B6CB8] hover:bg-[#085A9C] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {passwordSaving ? "Saving..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default BossQuartersHub;
