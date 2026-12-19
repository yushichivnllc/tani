// Same-origin proxy for the novelarchive.st JSON API.
// On Vercel (production) the server can always reach the API, so the client can
// fetch /api/novel?u=... without any CORS issues. In sandboxed dev previews the
// server has no egress and this route fails fast (502) — the client transport
// chain then falls back to direct + public CORS proxies.

import { NextRequest, NextResponse } from 'next/server';

const ALLOWED = /^https:\/\/(novelarchive\.st|www\.novelarchive\.st)\//;

export async function GET(req: NextRequest) {
  const u = req.nextUrl.searchParams.get('u');
  if (!u || !ALLOWED.test(u)) {
    return NextResponse.json({ error: 'invalid url' }, { status: 400 });
  }

  try {
    const res = await fetch(u, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
      cache: 'no-store',
    });
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch {
    return NextResponse.json({ error: 'upstream unreachable' }, { status: 502 });
  }
}
