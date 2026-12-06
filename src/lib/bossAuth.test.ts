import test from "node:test";
import assert from "node:assert/strict";
import {
  extractBearerToken,
  hashPassword,
  signBossToken,
  validateNewPassword,
  verifyBossToken,
  verifyConstantTimePlaintext,
  verifyPasswordHash,
} from "./bossAuth";

test("hashPassword and verifyPasswordHash verify matching and reject non-matching passwords", () => {
  const cred = hashPassword("roofing-2026");
  assert.ok(cred.salt.length >= 32);
  assert.ok(cred.hash.length >= 64);

  assert.equal(verifyPasswordHash("roofing-2026", { salt: cred.salt, hash: cred.hash }), true);
  assert.equal(verifyPasswordHash("wrong-pass", { salt: cred.salt, hash: cred.hash }), false);
  assert.equal(verifyPasswordHash("", { salt: cred.salt, hash: cred.hash }), false);
});

test("verifyConstantTimePlaintext matches exact secrets only", () => {
  assert.equal(verifyConstantTimePlaintext("paul-secret", "paul-secret"), true);
  assert.equal(verifyConstantTimePlaintext("paul-secret", "paul-secreX"), false);
  assert.equal(verifyConstantTimePlaintext("short", "much-longer-secret"), false);
  assert.equal(verifyConstantTimePlaintext("", ""), false);
});

test("validateNewPassword enforces minimum length and matching confirmation", () => {
  assert.equal(validateNewPassword("12345").ok, false);
  assert.equal(validateNewPassword("123456", "654321").ok, false);
  const valid = validateNewPassword("my-roof-pass", "my-roof-pass");
  assert.equal(valid.ok, true);
});

test("signBossToken and verifyBossToken validate signature and expiration", () => {
  const secret = "test-signing-secret-32-chars-minimum";
  const now = 1_700_000_000_000;
  const token = signBossToken(secret, 60_000, now);

  assert.equal(verifyBossToken(token, secret, now + 1000), true);
  assert.equal(verifyBossToken(token, secret, now + 61_000), false);
  assert.equal(verifyBossToken(token, "different-secret", now + 1000), false);
  assert.equal(verifyBossToken(`${token}x`, secret, now + 1000), false);
});

test("extractBearerToken parses Authorization header safely", () => {
  assert.equal(extractBearerToken("Bearer abc.123"), "abc.123");
  assert.equal(extractBearerToken("bearer  xyz.789 "), "xyz.789");
  assert.equal(extractBearerToken("Basic abc"), undefined);
  assert.equal(extractBearerToken(undefined), undefined);
});
