import type {NextConfig} from 'next';

// `TANI_BUILD_TARGET=apk` produces a fully static export in `out/` for the
// Capacitor Android WebView. Default builds keep the existing Next.js server
// behaviour (including /api/* routes) untouched.
const isApkExport = process.env.TANI_BUILD_TARGET === 'apk';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(isApkExport ? { output: 'export', trailingSlash: true } : {}),
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote images (KKPhim CDN + placeholders).
  images: {
    unoptimized: isApkExport,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**', // This allows any path under the hostname
      },
      {
        protocol: 'https',
        hostname: 'phimimg.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'img.ophim.live',
        port: '',
        pathname: '/**',
      },
    ],
  },
  transpilePackages: ['motion'],
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
