/** @type {import('next').NextConfig} */
const nextConfig = {
  // Don't advertise the framework, and never ship source maps to browsers
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' }
    ]
  },
  experimental: {
    optimizePackageImports: ['framer-motion', 'react-icons']
  }
}

module.exports = nextConfig

// Lets `next dev` read Cloudflare bindings and .dev.vars during local development
if (process.env.NODE_ENV === "development") {
  import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev()).catch(() => {});
}
