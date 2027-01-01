'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { APP_CI_FALLBACK_URL, APP_RELEASE_API_URL, findApkReleaseAsset, type AppRelease } from '@/lib/app-download';

/**
 * Uses the public release asset when available and keeps the current CI run as
 * a usable fallback until the first main-branch release has been published.
 */
export function AppDownloadButton({ className = '' }: { className?: string }) {
  const [href, setHref] = useState(APP_CI_FALLBACK_URL);
  const [isRelease, setIsRelease] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetch(APP_RELEASE_API_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    })
      .then(response => (response.ok ? (response.json() as Promise<AppRelease>) : null))
      .then(release => {
        const asset = findApkReleaseAsset(release);
        if (asset?.browser_download_url) {
          setHref(asset.browser_download_url);
          setIsRelease(true);
        }
      })
      .catch(error => {
        // Keep the CI fallback when GitHub is unavailable or rate-limited.
        if (error instanceof Error && error.name === 'AbortError') return;
        console.info('APK release lookup unavailable; using the CI fallback.');
      });

    return () => controller.abort();
  }, []);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      download={isRelease ? 't-anime.apk' : undefined}
      aria-label={isRelease ? 'Tải APK Android T-ANIME' : 'Mở bản build APK Android gần nhất'}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--terminal-accent)] px-5 text-sm font-black text-[var(--terminal-accent-contrast)] shadow-[0_10px_24px_rgba(var(--terminal-accent-rgb),0.25)] transition hover:-translate-y-0.5 hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--terminal-accent)] focus-visible:ring-offset-2 ${className}`}
    >
      <Download size={18} aria-hidden="true" />
      <span aria-live="polite">{isRelease ? 'Tải APK Android' : 'Mở bản build APK'}</span>
    </a>
  );
}
