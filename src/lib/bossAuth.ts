import crypto from "node:crypto";

export interface StoredBossCredential {
  salt: string;
  hash: string;
  createdAt: string;
  updatedAt?: string;
}

interface BossTokenPayload {
  sub: "boss";
  iat: number;
  exp: number;
  jti: string;
}

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64);
  return { salt, hash: derived.toString("hex") };
}

export function verifyPasswordHash(
  password: string,
  stored: Pick<StoredBossCredential, "salt" | "hash">
): boolean {
  if (!password || !stored?.salt || !stored?.hash) return false;
  try {
    const expected = Buffer.from(stored.hash, "hex");
    if (expected.length === 0) return false;
    const actual = crypto.scryptSync(password, stored.salt, expected.length);
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function verifyConstantTimePlaintext(candidate: string, expected: string): boolean {
  if (!candidate || !expected) return false;
  const a = crypto.createHash("sha256").update(candidate, "utf8").digest();
  const b = crypto.createHash("sha256").update(expected, "utf8").digest();
  return crypto.timingSafeEqual(a, b);
}

export function validateNewPassword(
  password: unknown,
  confirmPassword?: unknown
): { ok: true; password: string } | { ok: false; error: string } {
  if (typeof password !== "string" || password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }
  if (password.length > 128) {
    return { ok: false, error: "Password must be 128 characters or fewer." };
  }
  if (confirmPassword !== undefined && confirmPassword !== password) {
    return { ok: false, error: "Passwords do not match." };
  }
  return { ok: true, password };
}

export function signBossToken(
  secret: string,
  ttlMs = 8 * 60 * 60 * 1000,
  nowMs = Date.now()
): string {
  const payload: BossTokenPayload = {
    sub: "boss",
    iat: nowMs,
    exp: nowMs + ttlMs,
    jti: crypto.randomBytes(12).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyBossToken(
  token: string | undefined,
  secret: string,
  nowMs = Date.now()
): boolean {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return false;

  try {
    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(encoded)
      .digest("base64url");
    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return false;
    }
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<BossTokenPayload>;
    return (
      decoded.sub === "boss" &&
      typeof decoded.exp === "number" &&
      Number.isFinite(decoded.exp) &&
      decoded.exp > nowMs
    );
  } catch {
    return false;
  }
}

export function extractBearerToken(authHeader: string | undefined): string | undefined {
  if (typeof authHeader !== "string") return undefined;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() || undefined : undefined;
}
