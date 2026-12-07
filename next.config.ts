import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/": ["./public/questions/**/*.png"],
  },
};

export default nextConfig;
