import type { MetadataRoute } from "next";
import { systems } from "@/lib/content/systems";

const siteUrl = "https://tusharagrawal.dev";

const STATIC_PATHS = ["", "/self", "/capabilities", "/systems", "/history", "/engine", "/lab", "/channel"];

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `${siteUrl}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : path === "/engine" ? 0.9 : 0.7,
  }));

  const systemEntries: MetadataRoute.Sitemap = systems.map((s) => ({
    url: `${siteUrl}/systems/${s.slug}`,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticEntries, ...systemEntries];
}
