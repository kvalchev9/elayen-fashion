import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ELAYEN — Fashion Store",
    short_name: "ELAYEN",
    description: "ELAYEN — подбрана мода с изчистен дизайн.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f5f0",
    theme_color: "#f7f5f0",
    lang: "bg",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/elayen-app-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/elayen-app-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" }
    ]
  };
}
