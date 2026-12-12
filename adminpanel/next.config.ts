import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    externalDir: true,
  },
  turbopack: {
    root: path.resolve(__dirname, ".."),
  },
  reactCompiler: true,
};

export default nextConfig;
