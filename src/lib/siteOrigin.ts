const DEFAULT_SITE_ORIGIN = "https://paulroof.vercel.app";

export const SITE_ORIGIN = (
  (import.meta.env.VITE_SITE_ORIGIN as string | undefined)?.trim() || DEFAULT_SITE_ORIGIN
).replace(/\/$/, "");
