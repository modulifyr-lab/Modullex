import { NextResponse } from 'next/server'
import { fetchReleasesManifest } from '@/lib/releases'

export const dynamic = 'force-dynamic'

export async function GET(): Promise<NextResponse> {
  const manifest = await fetchReleasesManifest()
  return NextResponse.json(manifest, {
    status: 200,
    headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' },
  })
}
