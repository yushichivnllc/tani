import { NextRequest, NextResponse } from "next/server";

const ALLOWED_HOSTS = ["chikari.moe", "www.chikari.moe", "api.allorigins.win", "api.codetabs.com", "corsproxy.io", "chikari-moe.translate.goog"];
const TIMEOUT = 8000;

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("u");
  if (!raw) return NextResponse.json({ error: "missing url" }, { status: 400 });

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return NextResponse.json({ error: "invalid url" }, { status: 400 });
  }
  if (target.protocol !== "https:" && target.protocol !== "http:") {
    return NextResponse.json({ error: "bad protocol" }, { status: 400 });
  }
  if (!ALLOWED_HOSTS.includes(target.hostname)) {
    return NextResponse.json({ error: "host not allowed" }, { status: 400 });
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    // Cloudflare's challenge is friendlier to requests that look like a real
    // browser hitting the site — send a full Chrome-ish header set (best effort;
    // an interactive challenge may still block server egress).
    const res = await fetch(target.toString(), {
      redirect: "follow",
      signal: ctrl.signal,
      cache: "no-store",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "application/json, text/plain, */*",
        "Accept-Language": "en-US,en;q=0.9",
        Referer: "https://chikari.moe/",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Site": "same-origin",
        "Sec-Fetch-Dest": "empty",
        "sec-ch-ua": '"Chromium";v="131", "Not_A Brand";v="24"',
        "sec-ch-ua-mobile": "?0",
        "sec-ch-ua-platform": '"Windows"',
      },
    });
    const text = await res.text();
    // Cloudflare interactive challenge → signal failure fast so client races other legs
    if (!res.ok || /Just a moment|challenge-platform|cf_chl/i.test(text.slice(0, 2048))) {
      return NextResponse.json({ error: `upstream ${res.status}` }, { status: 502 });
    }
    return new NextResponse(text, {
      status: 200,
      headers: {
        "Content-Type": res.headers.get("Content-Type") || "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=120",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch {
    return NextResponse.json({ error: "upstream fetch failed" }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
