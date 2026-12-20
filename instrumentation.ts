// ─────────────────────────────────────────────
// Next.js Server Startup Guard
// Refuses to start production server if required database environment variables are missing.
// Lists missing variable NAMES only — never values.
// ─────────────────────────────────────────────

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NODE_ENV === 'production') {
    const { assertProductionDbConfig } = await import('./lib/config')
    assertProductionDbConfig()
  }
}
