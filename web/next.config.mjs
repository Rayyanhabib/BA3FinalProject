/** @type {import('next').NextConfig} */
const backend = process.env.BACKEND_URL;

const nextConfig = {
  reactStrictMode: true,
  // The browser calls /api/* on this origin; forward it to the backend when BACKEND_URL is set.
  async rewrites() {
    if (!backend) return [];
    return [{ source: "/api/:path*", destination: `${backend.replace(/\/$/, "")}/:path*` }];
  },
};

export default nextConfig;
