import { NextRequest, NextResponse } from 'next/server'
import {
  clearSessionCookie,
  destroySessionFromRequest,
  getSessionFromRequest,
  verifyCsrf,
  type AuthScope,
} from '@/lib/auth'
import { requireDatabaseOrResponse } from '@/lib/db-guard'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable

  const body = (await req.json().catch(() => ({}))) as { scope?: string }
  const scope: AuthScope = body.scope === 'admin' ? 'admin' : 'account'

  const session = await getSessionFromRequest(req, scope)
  if (session && !verifyCsrf(req, session)) {
    return NextResponse.json({ success: false, message: 'Invalid CSRF token.' }, { status: 403 })
  }

  await destroySessionFromRequest(req, scope)
  const res = NextResponse.json({ success: true }, { status: 200 })
  clearSessionCookie(res, scope)
  return res
}
