import rss from "@astrojs/rss";
import type { Lang } from "../config/site";
import { site } from "../config/site";
import { getStories, imgUrl } from "./content";
import { routes, storyPath, t } from "../i18n";

/** RSS feed of published stories in one language, newest first (max 30). */
export async function storyFeed(lang: Lang, siteUrl: URL) {
  const stories = (await getStories(lang)).slice(0, 30);
  return rss({
    title: `${site.name}: ${t(lang, "stories.title")}`,
    description: t(lang, "stories.intro"),
    site: new URL(routes.stories[lang], siteUrl).toString(),
    customData: `<language>${lang === "sw" ? "sw-tz" : "en"}</language>`,
    items: stories.map((s) => ({
      title: s.title,
      link: storyPath(lang, s.slug),
      pubDate: new Date(`${s.date}T09:00:00+03:00`),
      description: s.summary,
      categories: [s.focusArea.title, s.place.region],
      ...(s.mainImage
        ? {
            enclosure: {
              url: new URL(imgUrl(s.mainImage, 1200), siteUrl).toString(),
              type: s.mainImage.url.endsWith(".png")
                ? "image/png"
                : s.mainImage.url.endsWith(".jpg")
                  ? "image/jpeg"
                  : "image/webp",
              length: 0,
            },
          }
        : {}),
    })),
  });
}

export const feedPath: Record<Lang, string> = {
  sw: `${routes.stories.sw}rss.xml`,
  en: `${routes.stories.en}rss.xml`,
};
