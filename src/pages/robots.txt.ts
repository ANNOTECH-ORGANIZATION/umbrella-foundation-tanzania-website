import type { APIRoute } from "astro";
import { review } from "../lib/review";

export const GET: APIRoute = ({ site }) =>
  new Response(
    review
      ? "# Review copy of the website: not for search engines.\nUser-agent: *\nDisallow: /\n"
      : `User-agent: *\nAllow: /\n\nSitemap: ${new URL("sitemap-index.xml", site).href}\n`,
    {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    },
  );
