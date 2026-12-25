import { NextRequest, NextResponse } from 'next/server'
import {
  normalizeProductParam,
  resolveInstallerDownloadRedirect,
} from '@/lib/releases'

export const dynamic = 'force-dynamic'

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ product: string; tag: string; file: string }> }
): Promise<NextResponse> {
  const { product, tag, file } = await context.params
  const productSlug = normalizeProductParam(product)
  if (!productSlug) {
    return NextResponse.json({ error: 'Product not found.' }, { status: 404 })
  }

  const result = await resolveInstallerDownloadRedirect({
    productSlug,
    tagName: tag,
    fileName: file,
  })

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status })
  }

  return NextResponse.redirect(result.location, {
    status: 302,
    headers: {
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    },
  })
}
