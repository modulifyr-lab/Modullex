// ─────────────────────────────────────────────
// Next.js Server Startup Hook
// Database configuration is intentionally NOT enforced at startup so
// marketing pages remain available even when database settings are missing.
// Database-dependent routes return HTTP 503 and log missing setting NAMES once per minute.
// ─────────────────────────────────────────────

export async function register(): Promise<void> {
  // Intentionally no-op: do not throw on missing/invalid environment settings at boot.
}
