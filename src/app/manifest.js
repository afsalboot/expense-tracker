/** Web app manifest: name, colours and icons for "Add to home screen" / installed PWA. */
export default function manifest() {
  return {
    name: "SpendWise",
    short_name: "SpendWise",
    description: "Manage your personal finances smartly.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0b100e",
    theme_color: "#059669",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
