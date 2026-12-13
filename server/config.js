export const COOKIE_NAME = "sbp_session";
export const LIMITS = {
  maxJson: 600_000,
  maxImage: 2_500_000,
  sessionSeconds: 12 * 3600,
  maxAttempts: 5,
  attemptWindowMs: 10 * 60_000,
  maxProducts: 200,
  maxCategories: 20,
  maxGallery: 12,
};

export function readEnv(env = process.env) {
  const secret = env.SESSION_SECRET;
  const hash = env.ADMIN_PASSWORD_HASH;
  return { secret, hash, dev: Boolean(env.NETLIFY_DEV), ok: Boolean(secret && secret.length >= 32 && hash) };
}
