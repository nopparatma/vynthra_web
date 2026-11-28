import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The card pictures live in a bucket without CORS. Drawing them on a canvas through our own host
  // keeps the canvas exportable; only lib/share-image.ts uses this path.
  async rewrites() {
    return [{ source: '/card-img/:path*', destination: 'https://vynthra.s3.ap-southeast-2.amazonaws.com/:path*' }];
  },
};

export default nextConfig;
