import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tells Next.js the project root so it doesn't get confused by the
  // package-lock.json in the user home directory above this workspace.
  outputFileTracingRoot: path.resolve(__dirname),
};

export default nextConfig;
