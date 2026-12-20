import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "مستكشف القرآن",
    short_name: "مستكشف القرآن",
    description: "اقرأ القرآن الكريم واستكشف السور والأذكار ومواقيت الصلاة.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#38281b",
    theme_color: "#432d1c",
    icons: [
      {
        src: "/icons/quran-app-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/quran-app-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
