const repository = process.env.NEXT_PUBLIC_GITHUB_REPOSITORY || 'yushichivnllc/tani';

/** The workflow publishes this versioned release from the main branch. */
export const APP_RELEASE_TAG = 'v1.0.0';

/** Temporary fallback for the first public build; opens the Actions run page. */
export const APP_CI_FALLBACK_URL =
  process.env.NEXT_PUBLIC_APP_CI_URL ||
  `https://github.com/${repository}/actions/runs/53068784691`;

export const APP_RELEASE_API_URL = `https://api.github.com/repos/${repository}/releases/tags/${APP_RELEASE_TAG}`;

export type AppReleaseAsset = {
  name: string;
  browser_download_url?: string;
};

export type AppRelease = {
  assets?: AppReleaseAsset[];
};

/** Find the stable APK asset without trusting an incomplete release response. */
export function findApkReleaseAsset(release: AppRelease | null) {
  return release?.assets?.find(
    asset => asset.name === 't-anime.apk' && typeof asset.browser_download_url === 'string' && asset.browser_download_url.length > 0,
  );
}
