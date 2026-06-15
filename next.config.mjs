/** @type {import('next').NextConfig} */
const nextConfig = {
  // PWA will be added via next.config.js (CommonJS) — see README
  // Using standard next.config.mjs without next-pwa wrapper since
  // next-pwa requires CommonJS. The service worker is served
  // statically from /public/sw-custom.js and registered manually.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
};

export default nextConfig;
