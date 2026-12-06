import { useState, useEffect, type FormEvent } from "react";
import {
  Sparkles,
  Send,
  Copy,
  Check,
  Facebook,
  Image as ImageIcon,
  RefreshCw,
  Calendar,
  Clock,
  Trash2,
  ExternalLink,
  AlertCircle,
  ShieldCheck,
  RotateCcw,
  Camera,
  X,
} from "lucide-react";
import { GALLERY_ITEMS, CONTACT } from "../data/siteContent";
import { useBossAuth } from "../context/BossAuthContext";

async function downscaleSocialPhoto(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image"));
      el.src = objectUrl;
    });
    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(img, 0, 0, width, height);
    let dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    if (dataUrl.length > 750_000) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.55);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function getLocalDateOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getNextMondayDate(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = (8 - day) % 7 || 7;
  return getLocalDateOffset(diff);
}

const TOPIC_PRESETS = [
  { id: "metal", label: "Metal Roofing & 40-Yr Warranty" },
  { id: "emergency", label: "24/7 Emergency Leak Repair" },
  { id: "shingles", label: "IKO & BP Architectural Shingles" },
  { id: "inspection", label: "Free Seasonal Roof Inspection" },
];

interface ScheduledPost {
  id: string;
  message: string;
  imageUrl?: string;
  scheduledFor: string;
  createdAt: string;
  status: "scheduled" | "published" | "failed";
  metaPostId?: string;
  error?: string;
}

const META_CREDS_STORAGE_KEY = "pauls_meta_page_creds";
const LOCAL_QUEUE_STORAGE_KEY = "pauls_scheduled_fb_posts";

export function SocialPostStudio({ embedded = false }: { embedded?: boolean }) {
  const { bossFetch } = useBossAuth();
  const [selectedTopic, setSelectedTopic] = useState("metal");
  const [postText, setPostText] = useState(
    "Looking to upgrade your New Brunswick home with a lifetime metal roof? 🏠✨ Paul's Roofing brings 30 years of expert craftsmanship, 40-yr paint warranties, and 7 gorgeous colours to Quispamsis, Saint John, and surrounding areas. Get a free quote today! 📞 (506) 271-4162 #PaulsRoofing #MetalRoofing #NewBrunswick #Quispamsis"
  );
  const [selectedImage, setSelectedImage] = useState(GALLERY_ITEMS[0]?.src || "");
  const [pageId, setPageId] = useState(() => {
    try {
      const saved = localStorage.getItem(META_CREDS_STORAGE_KEY);
      return saved ? (JSON.parse(saved).pageId as string) || "" : "";
    } catch {
      return "";
    }
  });
  const [pageAccessToken, setPageAccessToken] = useState(() => {
    try {
      const saved = localStorage.getItem(META_CREDS_STORAGE_KEY);
      return saved ? (JSON.parse(saved).pageAccessToken as string) || "" : "";
    } catch {
      return "";
    }
  });
  const [rememberCreds, setRememberCreds] = useState(() => {
    try {
      return Boolean(localStorage.getItem(META_CREDS_STORAGE_KEY));
    } catch {
      return false;
    }
  });

  const [customPrompt, setCustomPrompt] = useState("");
  const [scheduleDate, setScheduleDate] = useState(() => getLocalDateOffset(1));
  const [scheduleTime, setScheduleTime] = useState("09:00");
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifiedPageName, setVerifiedPageName] = useState("");
  const [publishResult, setPublishResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [scheduledQueue, setScheduledQueue] = useState<ScheduledPost[]>([]);
  const [queueLoading, setQueueLoading] = useState(true);

  useEffect(() => {
    if (rememberCreds && (pageId.trim() || pageAccessToken.trim())) {
      try {
        localStorage.setItem(
          META_CREDS_STORAGE_KEY,
          JSON.stringify({ pageId: pageId.trim(), pageAccessToken: pageAccessToken.trim() })
        );
      } catch {
        // Ignore storage errors
      }
    } else if (!rememberCreds) {
      try {
        localStorage.removeItem(META_CREDS_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
  }, [rememberCreds, pageId, pageAccessToken]);

  useEffect(() => {
    let active = true;
    async function loadQueue() {
      setQueueLoading(true);
      try {
        const res = await bossFetch("/api/facebook/scheduled");
        const data = await res.json();
        if (active && res.ok && data.ok && Array.isArray(data.posts)) {
          setScheduledQueue(data.posts);
          setQueueLoading(false);
          return;
        }
      } catch {
        // Fall back to localStorage below
      }
      try {
        const saved = localStorage.getItem(LOCAL_QUEUE_STORAGE_KEY);
        if (active) {
          setScheduledQueue(saved ? JSON.parse(saved) : []);
        }
      } catch {
        if (active) setScheduledQueue([]);
      } finally {
        if (active) setQueueLoading(false);
      }
    }
    loadQueue();
    const timer = setInterval(loadQueue, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [bossFetch]);

  function syncLocalQueue(next: ScheduledPost[]) {
    try {
      localStorage.setItem(LOCAL_QUEUE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }

  async function handleGenerateAI(topicId: string, customOverride?: string) {
    setSelectedTopic(topicId);
    setGenerating(true);
    setPublishResult(null);
    try {
      const res = await bossFetch("/api/ai/social-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topicId,
          customPrompt: customOverride?.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.ok && data.postText) {
        setPostText(data.postText);
      }
    } catch {
      setPublishResult({
        ok: false,
        message: "Could not reach the AI generator right now. You can edit the post text directly.",
      });
    } finally {
      setGenerating(false);
    }
  }

  async function handleVerifyMeta() {
    setVerifying(true);
    setPublishResult(null);
    setVerifiedPageName("");
    try {
      const res = await bossFetch("/api/facebook/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageId: pageId.trim() || undefined,
          pageAccessToken: pageAccessToken.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setVerifiedPageName(data.name || "Connected Page");
        setPublishResult({
          ok: true,
          message: `Meta connection verified for "${data.name}" (${data.pageId}). Ready to publish & schedule!`,
        });
      } else {
        setPublishResult({
          ok: false,
          message: data.error || "Meta verification failed.",
        });
      }
    } catch {
      setPublishResult({
        ok: false,
        message: "Unable to verify Meta credentials right now.",
      });
    } finally {
      setVerifying(false);
    }
  }

  async function handlePublish(e: FormEvent) {
    e.preventDefault();
    if (!postText.trim()) return;

    setPublishing(true);
    setPublishResult(null);
    try {
      const res = await bossFetch("/api/facebook/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: postText,
          imageUrl: selectedImage || undefined,
          pageAccessToken: pageAccessToken.trim() || undefined,
          pageId: pageId.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        if (data.post) {
          setScheduledQueue((prev) => {
            const next = [data.post as ScheduledPost, ...prev];
            syncLocalQueue(next);
            return next;
          });
        }
        setPublishResult({
          ok: true,
          message: data.message || "Successfully pushed live to your Facebook Page!",
        });
      } else {
        throw new Error(data.error || "Failed to publish");
      }
    } catch (err) {
      setPublishResult({
        ok: false,
        message: err instanceof Error ? err.message : "Publishing error occurred.",
      });
    } finally {
      setPublishing(false);
    }
  }

  async function handleSchedulePost(e: FormEvent) {
    e.preventDefault();
    if (!postText.trim() || !scheduleDate) {
      setPublishResult({
        ok: false,
        message: "Please enter post text and select a schedule date.",
      });
      return;
    }

    setScheduling(true);
    setPublishResult(null);
    const scheduledFor = `${scheduleDate}T${scheduleTime}`;

    try {
      const res = await bossFetch("/api/facebook/scheduled", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: postText,
          imageUrl: selectedImage || undefined,
          scheduledFor,
          pageAccessToken: pageAccessToken.trim() || undefined,
          pageId: pageId.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok && data.post) {
        setScheduledQueue((prev) => {
          const next = [data.post as ScheduledPost, ...prev];
          syncLocalQueue(next);
          return next;
        });
        setPublishResult({
          ok: true,
          message:
            data.message ||
            `Post scheduled for ${scheduleDate} at ${scheduleTime}!`,
        });
        return;
      }
      throw new Error(data.error || "Server rejected scheduled post");
    } catch (err) {
      // If server returned an explicit Meta API error, surface it; otherwise fallback locally
      if (err instanceof Error && err.message.toLowerCase().includes("facebook")) {
        setPublishResult({ ok: false, message: err.message });
      } else {
        const newPost: ScheduledPost = {
          id: `SCH-${Date.now().toString(36).toUpperCase().slice(-6)}`,
          message: postText,
          imageUrl: selectedImage,
          scheduledFor,
          createdAt: new Date().toISOString(),
          status: "scheduled",
        };
        setScheduledQueue((prev) => {
          const next = [newPost, ...prev];
          syncLocalQueue(next);
          return next;
        });
        setPublishResult({
          ok: true,
          message: `Post saved to local queue for ${scheduleDate} at ${scheduleTime}.`,
        });
      }
    } finally {
      setScheduling(false);
    }
  }

  async function handlePublishQueuedNow(id: string) {
    setPublishingId(id);
    setPublishResult(null);
    try {
      const res = await bossFetch(`/api/facebook/scheduled/${encodeURIComponent(id)}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageAccessToken: pageAccessToken.trim() || undefined,
          pageId: pageId.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok && data.post) {
        setScheduledQueue((prev) => {
          const next = prev.map((p) => (p.id === id ? (data.post as ScheduledPost) : p));
          syncLocalQueue(next);
          return next;
        });
        setPublishResult({ ok: true, message: data.message || "Published live to Facebook!" });
      } else {
        throw new Error(data.error || "Could not publish queued post.");
      }
    } catch (err) {
      setPublishResult({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to publish queued post.",
      });
    } finally {
      setPublishingId(null);
    }
  }

  async function handleDeleteScheduled(id: string) {
    try {
      await bossFetch(`/api/facebook/scheduled/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    } catch {
      // Ignore network error if running purely static
    }
    setScheduledQueue((prev) => {
      const next = prev.filter((p) => p.id !== id);
      syncLocalQueue(next);
      return next;
    });
  }

  function handleCopy() {
    navigator.clipboard.writeText(postText);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  return (
    <section
      className={
        embedded
          ? "p-5 sm:p-6 bg-white"
          : "py-10 lg:py-14 bg-gradient-to-b from-[#EFF5FB] via-[#E4EFFA] to-[#D5E6F5] min-h-[80vh]"
      }
    >
      <div className={embedded ? "w-full" : "max-w-6xl mx-auto px-4 sm:px-6 lg:px-8"}>
        <div className={embedded ? "mb-6" : "text-center max-w-2xl mx-auto mb-10"}>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1877F2]/10 text-[#1877F2] font-display text-xs font-bold uppercase tracking-wider mb-2.5">
            <Facebook className="w-4 h-4 fill-current" />
            Meta &amp; Facebook Page Automation Studio
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#081A33] tracking-tight">
            Schedule &amp; Push Facebook Posts
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#47617F]">
            Draft AI roofing posts, attach portfolio photos, schedule future publish dates, and push directly to Paul&apos;s Facebook Page.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Post Composer & Queue */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-[#C3D6EA] bg-[#EFF5FB]/25 p-5 sm:p-6 shadow-xs space-y-5">
              <div>
                <label className="block text-xs font-bold text-[#081A33] uppercase tracking-wider mb-2.5">
                  1 &middot; Choose Topic or AI Prompt
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TOPIC_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={generating}
                      onClick={() => handleGenerateAI(preset.id)}
                      className={`px-4 py-3 rounded-xl border text-left text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                        selectedTopic === preset.id
                          ? "bg-[#081A33] text-white border-[#081A33] shadow-sm"
                          : "bg-white text-[#081A33] border-[#C3D6EA] hover:border-[#0B6CB8]"
                      }`}
                    >
                      <span>{preset.label}</span>
                      <Sparkles className={`w-3.5 h-3.5 shrink-0 ${generating ? "animate-spin" : ""}`} />
                    </button>
                  ))}
                </div>

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && customPrompt.trim()) {
                        e.preventDefault();
                        handleGenerateAI("custom", customPrompt);
                      }
                    }}
                    placeholder="Or write a custom job note (e.g. Finished charcoal metal roof in Rothesay)..."
                    aria-label="Custom AI post topic"
                    className="flex-1 rounded-xl border border-[#C3D6EA] bg-white px-3.5 py-2 text-xs text-[#081A33] placeholder-[#647D99] focus:outline-none focus:border-[#0B6CB8]"
                  />
                  <button
                    type="button"
                    disabled={generating || !customPrompt.trim()}
                    onClick={() => handleGenerateAI("custom", customPrompt)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B6CB8] hover:bg-[#085A9C] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${generating ? "animate-spin" : ""}`} />
                    Draft
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="postContent" className="block text-xs font-bold text-[#081A33] uppercase tracking-wider">
                    2 &middot; Post Message &amp; Emojis
                  </label>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => handleGenerateAI(selectedTopic)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6CB8] hover:underline cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${generating ? "animate-spin" : ""}`} />
                    Regenerate with AI
                  </button>
                </div>
                <textarea
                  id="postContent"
                  rows={5}
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  className="w-full rounded-xl border border-[#C3D6EA] bg-white p-4 text-sm text-[#081A33] placeholder-[#47617F] focus:outline-none focus:border-[#0B6CB8]"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <label className="block text-xs font-bold text-[#081A33] uppercase tracking-wider">
                    3 &middot; Select Portfolio Image or Upload Job Photo
                  </label>
                  <div className="flex items-center gap-2">
                    {selectedImage?.startsWith("data:image/") && (
                      <button
                        type="button"
                        onClick={() => setSelectedImage(GALLERY_ITEMS[0]?.src || "")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#C3D6EA] bg-white text-[11px] font-semibold text-[#47617F] hover:text-red-700 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        Clear Custom Photo
                      </button>
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#0B6CB8]/40 bg-white hover:border-[#0B6CB8] text-[11px] font-bold text-[#081A33] cursor-pointer">
                      <Camera className="w-3.5 h-3.5 text-[#0B6CB8]" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          try {
                            const dataUrl = await downscaleSocialPhoto(file);
                            setSelectedImage(dataUrl);
                            setPublishResult(null);
                          } catch {
                            setPublishResult({
                              ok: false,
                              message: "Could not read that photo. Please try a JPEG or PNG.",
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto p-1">
                  {GALLERY_ITEMS.map((item, idx) => {
                    const isSelected = selectedImage === item.src;
                    return (
                      <button
                        key={`${item.src}-${idx}`}
                        type="button"
                        onClick={() => setSelectedImage(isSelected ? "" : item.src)}
                        className={`relative rounded-xl overflow-hidden border-2 aspect-square cursor-pointer transition-all ${
                          isSelected
                            ? "border-[#1877F2] ring-2 ring-[#1877F2]/30 scale-[1.02]"
                            : "border-[#C3D6EA] opacity-80 hover:opacity-100"
                        }`}
                      >
                        <img src={item.src} alt={item.alt} className="w-full h-full object-cover" />
                        {isSelected && (
                          <div className="absolute inset-0 bg-[#1877F2]/20 flex items-center justify-center">
                            <Check className="w-5 h-5 text-white drop-shadow-md" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Schedule Send Controls */}
              <div className="border-t border-[#C3D6EA] pt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-[#081A33] uppercase tracking-wider">
                    4 &middot; Schedule Send Date &amp; Time
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setScheduleDate(getLocalDateOffset(1));
                        setScheduleTime("09:00");
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#C3D6EA] hover:border-[#0B6CB8] text-[11px] font-semibold text-[#081A33] cursor-pointer"
                    >
                      Tomorrow 9 AM
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScheduleDate(getLocalDateOffset(3));
                        setScheduleTime("18:00");
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#C3D6EA] hover:border-[#0B6CB8] text-[11px] font-semibold text-[#081A33] cursor-pointer"
                    >
                      +3 Days 6 PM
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScheduleDate(getNextMondayDate());
                        setScheduleTime("09:00");
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#C3D6EA] hover:border-[#0B6CB8] text-[11px] font-semibold text-[#081A33] cursor-pointer"
                    >
                      Next Mon 9 AM
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 rounded-xl border border-[#C3D6EA] px-3.5 py-2.5 bg-white">
                    <Calendar className="w-4 h-4 text-[#0B6CB8] shrink-0" />
                    <input
                      type="date"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      className="w-full bg-transparent text-xs sm:text-sm text-[#081A33] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-[#C3D6EA] px-3.5 py-2.5 bg-white">
                    <Clock className="w-4 h-4 text-[#0B6CB8] shrink-0" />
                    <input
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="w-full bg-transparent text-xs sm:text-sm text-[#081A33] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-[#C3D6EA] pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xs font-bold text-[#081A33] uppercase tracking-wider">
                    Meta Graph API Credentials (For Direct Publishing)
                  </h3>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#2A3D57] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberCreds}
                        onChange={(e) => setRememberCreds(e.target.checked)}
                        className="rounded border-[#C3D6EA]"
                      />
                      Save on this device
                    </label>
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={handleVerifyMeta}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#C3D6EA] bg-white hover:border-[#0B6CB8] text-[11px] font-bold text-[#081A33] cursor-pointer disabled:opacity-50"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0B6CB8]" />
                      {verifying ? "Checking..." : verifiedPageName ? `Verified: ${verifiedPageName}` : "Verify Page"}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={pageId}
                    onChange={(e) => {
                      setPageId(e.target.value);
                      setVerifiedPageName("");
                    }}
                    placeholder="Meta Page ID (e.g. 61577716957565)"
                    className="w-full rounded-lg border border-[#C3D6EA] bg-white px-3.5 py-2 text-xs text-[#081A33]"
                  />
                  <input
                    type="password"
                    value={pageAccessToken}
                    onChange={(e) => {
                      setPageAccessToken(e.target.value);
                      setVerifiedPageName("");
                    }}
                    placeholder="Meta Page Access Token"
                    className="w-full rounded-lg border border-[#C3D6EA] bg-white px-3.5 py-2 text-xs text-[#081A33]"
                  />
                </div>
              </div>

              {publishResult && (
                <div
                  className={`p-4 rounded-xl text-xs sm:text-sm font-semibold flex items-start gap-2.5 ${
                    publishResult.ok
                      ? "bg-[#cbead7]/80 border border-[#86efac] text-[#14532d]"
                      : "bg-red-50 border border-red-200 text-red-900"
                  }`}
                  role="status"
                >
                  {publishResult.ok ? (
                    <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#15803d]" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  )}
                  <div>{publishResult.message}</div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={publishing || !postText.trim()}
                  onClick={handlePublish}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#1877F2] hover:bg-[#165fe6] text-white font-display text-sm font-bold shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Send className={`w-4 h-4 ${publishing ? "animate-bounce" : ""}`} />
                  {publishing ? "Publishing..." : "Publish Now"}
                </button>

                <button
                  type="button"
                  disabled={scheduling || !postText.trim() || !scheduleDate}
                  onClick={handleSchedulePost}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#081A33] hover:bg-[#0B6CB8] text-white font-display text-sm font-bold shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Clock className="w-4 h-4 text-[#45BCFF]" />
                  {scheduling ? "Scheduling..." : "Schedule Send"}
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-full border border-[#C3D6EA] bg-white hover:bg-[#EFF5FB] text-[#081A33] font-display text-sm font-bold cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[#15803d]" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Copied!" : "Copy Text"}
                </button>
              </div>
            </div>

            {/* Scheduled Queue Box */}
            <div className="rounded-2xl border border-[#C3D6EA] bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#081A33] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#0E8FE8]" />
                  Scheduled Post Queue ({scheduledQueue.length})
                </h3>
                <span className="text-xs text-[#47617F]">Persisted on server</span>
              </div>

              {queueLoading ? (
                <p className="text-xs text-[#47617F] py-4 text-center">Loading scheduled queue...</p>
              ) : scheduledQueue.length === 0 ? (
                <p className="text-xs text-[#47617F] py-4 text-center">
                  No posts currently scheduled. Pick a date &amp; time above and click Schedule Send.
                </p>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {scheduledQueue.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border border-[#C3D6EA]/80 bg-[#EFF5FB]/40 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0E8FE8]/15 text-[#0B6CB8] text-[10px] font-bold">
                            <Clock className="w-3 h-3" />
                            {item.scheduledFor.replace("T", " at ")}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                              item.status === "published"
                                ? "bg-emerald-100 text-emerald-800"
                                : item.status === "failed"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {item.status === "published"
                              ? "Published"
                              : item.status === "failed"
                                ? "Failed"
                                : item.metaPostId
                                  ? "Scheduled on Meta"
                                  : "Queued"}
                          </span>
                        </div>
                        <p className="text-xs text-[#081A33] line-clamp-2 font-medium">{item.message}</p>
                        {item.error && <p className="text-[11px] text-red-700">{item.error}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setPostText(item.message);
                            if (item.imageUrl !== undefined) setSelectedImage(item.imageUrl);
                            setPublishResult({ ok: true, message: "Loaded post into composer." });
                          }}
                          title="Load into composer"
                          aria-label="Load post into composer"
                          className="p-2 rounded-lg text-[#47617F] hover:text-[#0B6CB8] hover:bg-white transition-colors cursor-pointer shrink-0"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        {item.status !== "published" && (
                          <button
                            type="button"
                            disabled={publishingId === item.id}
                            onClick={() => handlePublishQueuedNow(item.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#165fe6] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {publishingId === item.id ? "Sending..." : "Send Now"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteScheduled(item.id)}
                          className="p-2 rounded-lg text-[#47617F] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                          aria-label="Delete scheduled post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Facebook Preview + Setup Guide */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <h3 className="font-display text-xs font-bold text-[#081A33] uppercase tracking-wider px-1 mb-3">
                Live Facebook Preview
              </h3>
              <div className="rounded-2xl border border-[#C3D6EA] bg-white shadow-md overflow-hidden">
                <div className="p-4 flex items-center gap-3 border-b border-[#EFF5FB]">
                  <div className="w-10 h-10 rounded-full bg-[#081A33] flex items-center justify-center text-white font-display font-extrabold text-sm shrink-0">
                    PR
                  </div>
                  <div>
                    <h4 className="font-display text-sm font-bold text-[#081A33] flex items-center gap-1.5">
                      {verifiedPageName || "Paul's Roofing"}
                      <span className="w-3.5 h-3.5 rounded-full bg-[#1877F2] text-white text-[9px] flex items-center justify-center font-bold">
                        ✓
                      </span>
                    </h4>
                    <p className="text-[11px] text-[#47617F]">Just now &middot; Quispamsis, NB</p>
                  </div>
                </div>

                <div className="px-4 py-3 text-sm text-[#081A33] whitespace-pre-wrap leading-relaxed">
                  {postText || "Your post text will appear here..."}
                </div>

                {selectedImage ? (
                  <div className="relative bg-[#050D20] aspect-[16/10] overflow-hidden">
                    <img src={selectedImage} alt="Post attachment" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="px-4 py-6 bg-[#EFF5FB]/60 border-t border-[#EFF5FB] text-center text-xs text-[#47617F] flex items-center justify-center gap-2">
                    <ImageIcon className="w-4 h-4" />
                    No photo selected (text-only post)
                  </div>
                )}

                <div className="px-4 py-3 bg-[#EFF5FB]/30 border-t border-[#EFF5FB] flex items-center justify-between text-xs text-[#47617F]">
                  <span>Paul&apos;s Roofing Page Preview</span>
                  <span>Quispamsis &amp; Southern NB</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#EFF5FB] border border-[#C3D6EA] p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#081A33]">
                Connecting Meta for Auto-Publishing
              </h3>
              <ol className="space-y-1.5 text-xs text-[#2A3D57] list-decimal list-inside leading-relaxed">
                <li>
                  Open{" "}
                  <a
                    href="https://developers.facebook.com/tools/explorer/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#0B6CB8] underline"
                  >
                    Meta Graph API Explorer
                  </a>{" "}
                  and select your Paul&apos;s Roofing Page.
                </li>
                <li>
                  Grant <code className="bg-white px-1 py-0.5 rounded border border-[#C3D6EA]">pages_manage_posts</code> and{" "}
                  <code className="bg-white px-1 py-0.5 rounded border border-[#C3D6EA]">pages_read_engagement</code>.
                </li>
                <li>Paste the Page ID and Page Access Token on the left, or set <code className="bg-white px-1 py-0.5 rounded border border-[#C3D6EA]">FB_PAGE_ID</code> and <code className="bg-white px-1 py-0.5 rounded border border-[#C3D6EA]">FB_PAGE_ACCESS_TOKEN</code> in your server environment.</li>
              </ol>
              <a
                href={CONTACT.facebookHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B6CB8] hover:underline pt-1"
              >
                Open Paul&apos;s Facebook Page
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default SocialPostStudio;
