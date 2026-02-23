import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const configRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: {
    root: configRoot,
  },
};

export default nextConfig;
