/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  cacheComponents: true,
  // Lets the Capacitor apps on your phone use the dev server over Wi-Fi.
  // Update this if your PC's local IP changes (also in capacitor.config.ts).
  allowedDevOrigins: ["192.168.1.37"],
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
