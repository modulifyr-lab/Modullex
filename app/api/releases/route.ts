import { NextResponse } from 'next/server'
import { fetchReleasesManifest } from '@/lib/releases'

export async function GET(): Promise<NextResponse> {
  const manifest = await fetchReleasesManifest()
  return NextResponse.json(manifest, { status: 200 })
}
