/** @type {import('next').NextConfig} */
const gh = process.env.GH_PAGES === "1";
const base = gh ? "/worldcup2026-dashboard" : "";

const nextConfig = {
  output: "export",
  images: { unoptimized: true },
  basePath: base,
  assetPrefix: base,
  reactStrictMode: true,
};

export default nextConfig;
