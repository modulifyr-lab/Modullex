import { NextResponse } from 'next/server'
import { getConfigHealthReport } from '@/lib/config'

export const dynamic = 'force-dynamic'

export async function GET(): Promise<NextResponse> {
  const report = getConfigHealthReport()
  return NextResponse.json(
    {
      status: report.status,
      missing: report.missing,
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    }
  )
}
