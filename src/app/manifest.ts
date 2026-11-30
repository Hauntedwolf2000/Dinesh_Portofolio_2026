import type { MetadataRoute } from "next";
import { site, pageTitle } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: pageTitle,
    short_name: site.name,
    description: site.description,
    start_url: "/",
    display: "standalone",
    background_color: "#0b0b0f",
    theme_color: "#0b0b0f",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
