// ─────────────────────────────────────────────
// Modullex — Shared HTTP 503 Guard for Database-Dependent Routes
// ─────────────────────────────────────────────

import { NextResponse } from 'next/server'
import {
  DatabaseNotConfiguredError,
  getDatabaseConfigurationError,
  logMissingDatabaseConfigOnce,
} from './db'

export const DATABASE_UNAVAILABLE_MESSAGE =
  'Service is temporarily unavailable. Please try again shortly.'

export function databaseUnavailableResponse(missing?: string[]): NextResponse {
  const names = missing && missing.length > 0 ? missing : getDatabaseConfigurationError()
  if (names.length > 0) {
    logMissingDatabaseConfigOnce(names)
  }
  return NextResponse.json(
    {
      success: false,
      error: DATABASE_UNAVAILABLE_MESSAGE,
      message: DATABASE_UNAVAILABLE_MESSAGE,
    },
    {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    }
  )
}

export function requireDatabaseOrResponse(): NextResponse | null {
  const missing = getDatabaseConfigurationError()
  if (missing.length > 0) {
    return databaseUnavailableResponse(missing)
  }
  return null
}

export function handleDatabaseConfigError(err: unknown): NextResponse | null {
  if (err instanceof DatabaseNotConfiguredError) {
    return databaseUnavailableResponse(err.missing)
  }
  return null
}
