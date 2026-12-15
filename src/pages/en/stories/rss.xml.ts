import type { APIRoute } from "astro";
import { storyFeed } from "../../../lib/feed";

export const GET: APIRoute = ({ site }) => storyFeed("en", site!);
