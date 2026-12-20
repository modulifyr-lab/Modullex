import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest, type AuthScope } from '@/lib/auth'
import { requireDatabaseOrResponse } from '@/lib/db-guard'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const dbUnavailable = requireDatabaseOrResponse()
  if (dbUnavailable) return dbUnavailable

  const scopeParam = req.nextUrl.searchParams.get('scope')
  const scope: AuthScope = scopeParam === 'admin' ? 'admin' : 'account'

  const session = await getSessionFromRequest(req, scope)
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 })
  }

  return NextResponse.json(
    {
      authenticated: true,
      email: session.email,
      scope: session.scope,
      csrfToken: session.csrf_token,
      expiresAt: session.expires_at,
    },
    { status: 200 }
  )
}
