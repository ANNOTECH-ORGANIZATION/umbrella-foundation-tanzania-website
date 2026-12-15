import type { DocumentActionComponent } from "sanity";
import { sitePath } from "../structure/pages";

const SITE = (process.env.SANITY_STUDIO_SITE_URL || "https://umbrellafoundation.or.tz").replace(/\/$/, "");

/** "View on website": opens the live page of a published story or page in a new tab. */
export const viewOnSiteAction: DocumentActionComponent = (props) => {
  const published = props.published as Parameters<typeof sitePath>[0] | null;
  const path = published ? sitePath(published) : null;
  const fromDraft = sitePath((props.draft ?? props.published) as Parameters<typeof sitePath>[0]);
  if (!fromDraft) return null;
  return {
    label: "View on website",
    title: path ? "Opens the live page in a new tab." : "Publish first: this is not on the website yet.",
    disabled: !path,
    onHandle: () => {
      if (path) window.open(`${SITE}${path}`, "_blank", "noopener");
    },
  };
};
viewOnSiteAction.displayName = "ViewOnSiteAction";
