import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [{ source: '/card-img/:path*', destination: 'https://vynthra.s3.ap-southeast-2.amazonaws.com/:path*' }];
  },
};

export default nextConfig;
