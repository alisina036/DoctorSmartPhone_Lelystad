/** @type {import('next').NextConfig} */
// Netlify's CDN bewaart deze pagina's 5 minuten en toont daarna nog een uur de vorige versie terwijl hij ververst.
// De pagina's lezen alleen de (al gecachte) catalogus; het eigen Cache-Control van Next.js voor de browser blijft ongemoeid.
const CDN_CACHE = [
  { key: "Netlify-CDN-Cache-Control", value: "public, max-age=300, stale-while-revalidate=3600, durable" },
]

const nextConfig = {
  async headers() {
    return [
      { source: "/telefoons", headers: CDN_CACHE },
      { source: "/tablets", headers: CDN_CACHE },
      { source: "/reparatie/:merk", headers: CDN_CACHE },
    ]
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "fdn2.gsmarena.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
}

export default nextConfig
