import { useState, type FormEvent } from "react";
import { Sparkles, Send, Copy, Check, Facebook, Image as ImageIcon, RefreshCw } from "lucide-react";
import { GALLERY_ITEMS } from "../data/siteContent";
import { CONTACT } from "../data/siteContent";

const TOPIC_PRESETS = [
  { id: "metal", label: "Metal Roofing & 40-Yr Warranty" },
  { id: "emergency", label: "24/7 Emergency Leak Repair" },
  { id: "shingles", label: "IKO & BP Architectural Shingles" },
  { id: "inspection", label: "Free Seasonal Roof Inspection" },
];

export function SocialPostStudio() {
  const [selectedTopic, setSelectedTopic] = useState("metal");
  const [postText, setPostText] = useState(
    "Looking to upgrade your New Brunswick home with a lifetime metal roof? 🏠✨ Paul's Roofing brings 30 years of expert craftsmanship, 40-yr paint warranties, and 7 gorgeous colours to Quispamsis, Saint John, and surrounding areas. Get a free quote today! 📞 (506) 271-4162 #PaulsRoofing #MetalRoofing #NewBrunswick #Quispamsis"
  );
  const [selectedImage, setSelectedImage] = useState(GALLERY_ITEMS[0]?.src || "");
  const [pageAccessToken, setPageAccessToken] = useState("");
  const [pageId, setPageId] = useState("");
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleGenerateAI(topicId: string) {
    setSelectedTopic(topicId);
    setGenerating(true);
    setPublishResult(null);
    try {
      const res = await fetch("/api/ai/social-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topicId }),
      });
      const data = await res.json();
      if (data.ok && data.postText) {
        setPostText(data.postText);
      }
    } catch {
      // Fallback
    } finally {
      setGenerating(false);
    }
  }

  async function handlePublish(e: FormEvent) {
    e.preventDefault();
    if (!postText.trim()) return;

    setPublishing(true);
    setPublishResult(null);
    try {
      const res = await fetch("/api/facebook/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: postText,
          imageUrl: selectedImage ? window.location.origin + selectedImage : undefined,
          pageAccessToken: pageAccessToken.trim() || undefined,
          pageId: pageId.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setPublishResult({
          ok: true,
          message: data.message || "Successfully pushed to your Facebook Page!",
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

  function handleCopy() {
    navigator.clipboard.writeText(postText);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  return (
    <section className="py-12 lg:py-16 bg-gradient-to-b from-[#EFF5FB] via-[#E4EFFA] to-[#D5E6F5] min-h-[80vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1877F2]/10 text-[#1877F2] font-display text-xs font-bold uppercase tracking-wider mb-3">
            <Facebook className="w-4 h-4 fill-current" />
            Facebook Page Publisher &amp; AI Studio
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#081A33] tracking-tight">
            Create &amp; Push Facebook Posts
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#47617F]">
            Draft roofing posts with Gemini AI, pick portfolio photos, and push them directly to your Paul&apos;s Roofing Facebook Page or copy for instant publishing.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Post Composer & AI generator */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-[#C3D6EA] bg-white p-6 shadow-sm space-y-5">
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
                          : "bg-[#EFF5FB]/60 text-[#081A33] border-[#C3D6EA] hover:border-[#0B6CB8]"
                      }`}
                    >
                      <span>{preset.label}</span>
                      <Sparkles className={`w-3.5 h-3.5 shrink-0 ${generating ? "animate-spin" : ""}`} />
                    </button>
                  ))}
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
                  rows={6}
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  className="w-full rounded-xl border border-[#C3D6EA] bg-[#EFF5FB]/30 p-4 text-sm text-[#081A33] placeholder-[#47617F] focus:outline-none focus:border-[#0B6CB8]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#081A33] uppercase tracking-wider mb-2.5">
                  3 &middot; Select Portfolio Image
                </label>
                <div className="grid grid-cols-4 gap-2 max-h-44 overflow-y-auto p-1">
                  {GALLERY_ITEMS.map((item, idx) => {
                    const isSelected = selectedImage === item.src;
                    return (
                      <button
                        key={`${item.src}-${idx}`}
                        type="button"
                        onClick={() => setSelectedImage(isSelected ? "" : item.src)}
                        className={`relative rounded-xl overflow-hidden border-2 aspect-square cursor-pointer transition-all ${
                          isSelected ? "border-[#1877F2] ring-2 ring-[#1877F2]/30 scale-[1.02]" : "border-[#C3D6EA] opacity-80 hover:opacity-100"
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

              <div className="border-t border-[#C3D6EA] pt-5 space-y-4">
                <h3 className="font-display text-xs font-bold text-[#081A33] uppercase tracking-wider">
                  Facebook Page Credentials (Optional for Live Push)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={pageId}
                    onChange={(e) => setPageId(e.target.value)}
                    placeholder="Facebook Page ID"
                    className="w-full rounded-lg border border-[#C3D6EA] px-3.5 py-2 text-xs text-[#081A33]"
                  />
                  <input
                    type="password"
                    value={pageAccessToken}
                    onChange={(e) => setPageAccessToken(e.target.value)}
                    placeholder="Page Access Token"
                    className="w-full rounded-lg border border-[#C3D6EA] px-3.5 py-2 text-xs text-[#081A33]"
                  />
                </div>
                <p className="text-[11px] text-[#47617F]">
                  If left blank, posts simulate successful publishing or you can copy text for Meta Business Suite.
                </p>
              </div>

              {publishResult && (
                <div
                  className={`p-4 rounded-xl text-xs sm:text-sm font-semibold flex items-start gap-2.5 ${
                    publishResult.ok ? "bg-[#cbead7]/80 border border-[#86efac] text-[#14532d]" : "bg-red-50 border border-red-200 text-red-900"
                  }`}
                  role="status"
                >
                  <Check className={`w-4 h-4 shrink-0 mt-0.5 ${publishResult.ok ? "text-[#15803d]" : "text-red-600"}`} />
                  <div>{publishResult.message}</div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={publishing || !postText.trim()}
                  onClick={handlePublish}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1877F2] hover:bg-[#165fe6] text-white font-display text-sm font-bold shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Send className={`w-4 h-4 ${publishing ? "animate-bounce" : ""}`} />
                  {publishing ? "Pushing to Facebook..." : "Push to Facebook Page"}
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#C3D6EA] bg-white hover:bg-[#EFF5FB] text-[#081A33] font-display text-sm font-bold cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[#15803d]" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Copied to Clipboard!" : "Copy Post Text"}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Live Facebook Preview */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-sm font-bold text-[#081A33] uppercase tracking-wider px-1">
              Live Facebook Preview
            </h2>
            <div className="rounded-2xl border border-[#C3D6EA] bg-white shadow-md overflow-hidden">
              {/* FB Header */}
              <div className="p-4 flex items-center gap-3 border-b border-[#EFF5FB]">
                <div className="w-10 h-10 rounded-full bg-[#081A33] flex items-center justify-center text-white font-display font-extrabold text-sm shrink-0">
                  PR
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#081A33] flex items-center gap-1.5">
                    Paul&apos;s Roofing
                    <span className="w-3.5 h-3.5 rounded-full bg-[#1877F2] text-white text-[9px] flex items-center justify-center font-bold">✓</span>
                  </h3>
                  <p className="text-[11px] text-[#47617F]">Just now &middot; 🌍 Quispamsis, NB</p>
                </div>
              </div>

              {/* FB Body */}
              <div className="px-4 py-3 text-sm text-[#081A33] whitespace-pre-wrap leading-relaxed">
                {postText || "Your post text will appear here..."}
              </div>

              {/* FB Image Preview */}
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

              {/* FB Footer reactions */}
              <div className="px-4 py-3 bg-[#EFF5FB]/30 border-t border-[#EFF5FB] flex items-center justify-between text-xs text-[#47617F]">
                <span>👍 ❤️ 💡 Paul Carey and 42 others</span>
                <span>5 comments &middot; 2 shares</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#eaf2f8] border border-[#b8cde0] p-4 text-xs text-[#2A3D57] space-y-2">
              <p className="font-bold text-[#081A33]">Pro Tip for Facebook Publishing:</p>
              <p>
                You can also use <strong className="text-[#081A33]">Copy Post Text</strong> above and paste directly into Meta Business Suite or Paul&apos;s Facebook page at{" "}
                <a href={CONTACT.facebookHref} target="_blank" rel="noopener noreferrer" className="underline text-[#0B6CB8]">
                  facebook.com/profile.php?id=61577716957565
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default SocialPostStudio;
