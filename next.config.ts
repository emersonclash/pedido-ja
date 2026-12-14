import type { NextConfig } from 'next';

// Export estático: gera a pasta "out", publicada no Firebase Hosting.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
