import type { CapacitorConfig } from "@capacitor/cli";

// SpendWise renders on the server (Server Components + Server Actions), so the
// native apps load the running Next.js site instead of bundled static files.
//
//   Development: your PC's dev server on the same Wi-Fi (default below).
//   Release:     your deployed HTTPS site, e.g.
//                CAP_SERVER_URL=https://spendwise.example.com npx cap sync
//
// Run `npx cap sync` after changing the URL so it is copied into the native projects.
const serverUrl = process.env.CAP_SERVER_URL ?? "http://192.168.1.37:3000";

const config: CapacitorConfig = {
  appId: "com.spendwise.app",
  appName: "SpendWise",
  // Only the offline/error page lives here; the app itself comes from serverUrl.
  webDir: "capacitor/www",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"), // plain HTTP is only for local development
    errorPath: "offline.html",
  },
  android: {
    allowMixedContent: false,
  },
  ios: {
    contentInset: "never",
  },
};

export default config;
