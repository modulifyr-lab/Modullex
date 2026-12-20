import { NextRequest, NextResponse } from 'next/server'

function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV !== 'production'
  const paddleOrigins = [
    'https://cdn.paddle.com',
    'https://sandbox-cdn.paddle.com',
    'https://checkout.paddle.com',
    'https://sandbox-checkout.paddle.com',
    'https://api.paddle.com',
    'https://sandbox-api.paddle.com',
    'https://buy.paddle.com',
    'https://sandbox-buy.paddle.com',
  ]

  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    'https://cdn.paddle.com',
    'https://sandbox-cdn.paddle.com',
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(' ')

  const styleSrc = [
    "'self'",
    "'unsafe-inline'",
    'https://fonts.googleapis.com',
    'https://cdn.paddle.com',
    'https://sandbox-cdn.paddle.com',
  ].join(' ')

  const connectSrc = [
    "'self'",
    ...paddleOrigins,
    'https://*.supabase.co',
  ].join(' ')

  const frameSrc = [
    "'self'",
    'https://checkout.paddle.com',
    'https://sandbox-checkout.paddle.com',
    'https://buy.paddle.com',
    'https://sandbox-buy.paddle.com',
  ].join(' ')

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    `style-src ${styleSrc}`,
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https:",
    `connect-src ${connectSrc}`,
    `frame-src ${frameSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://checkout.paddle.com https://sandbox-checkout.paddle.com",
  ].join('; ')
}

export function middleware(req: NextRequest): NextResponse {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  const nonce = Buffer.from(bytes).toString('base64')

  const csp = buildCsp(nonce)

  const requestHeaders = new Headers(req.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  })

  response.headers.set('Content-Security-Policy', csp)
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains'
  )
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=()'
  )

  return response
}

export const config = {
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico|screenshots/).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
