import type { MetadataRoute } from "next";

/**
 * Web app manifest. Installed (Android, desktop Chrome/Edge, or iOS Add to Home Screen),
 * Rasa runs standalone: no browser toolbar, so the TabBar sits on the home indicator as in
 * the prototype. In a browser tab the browser's own toolbar always shows.
 * Icons are generated from the Rasa mark: app/icons/[variant]/route.tsx, app/apple-icon.tsx.
 * Offline support: public/sw.js, registered by components/pwa/PwaSetup.tsx.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Rasa",
    short_name: "Rasa",
    description: "Learn Sri Lankan cooking: recipes, a dish scanner and live classes.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    // A manifest can't read CSS variables: these mirror --sand and --card in app/globals.css.
    background_color: "#f6f2ea",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
