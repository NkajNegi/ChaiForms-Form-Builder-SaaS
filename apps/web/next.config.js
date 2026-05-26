/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/trpc/:path*",
        destination: "http://127.0.0.1:3001/trpc/:path*",
      },
    ];
  },
};

export default nextConfig;
