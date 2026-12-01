import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    const rawApiUrl = process.env.API_INTERNAL_URL?.trim().replace(/\/+$/, '');
    const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
    const apiInternalUrl = rawApiUrl || (isProduction ? '' : 'http://localhost:4000');

    if (!apiInternalUrl) {
      return [];
    }

    return [
      {
        source: '/api/:path*',
        destination: `${apiInternalUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
