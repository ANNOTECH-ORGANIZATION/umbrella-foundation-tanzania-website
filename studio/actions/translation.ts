/**
 * "Create English version" / "Create Kiswahili version" (docs/09-editor-guide.md).
 *
 * Opens the other-language version if it exists; otherwise creates a draft in the other
 * language with the same translation group. It copies only what does not depend on language
 * (dates, place, the matching focus area, photos, the source post link). It never copies text,
 * photo alt text or captions, consent or approval: those are written and approved again for
 * each language, and stories are never machine-translated.
 */
import { useState } from "react";
import { useClient, type DocumentActionComponent, type DocumentBadgeComponent } from "sanity";
import { useRouter } from "sanity/router";

import { COPY, MATCH, translationDraft, type Doc, type Lang } from "./translationDraft";
import { pageId } from "../structure/pages";

export const TRANSLATABLE = Object.keys(COPY);

const LABEL: Record<Lang, string> = { en: "Create English version", sw: "Create Kiswahili version" };

export const createTranslationAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion: "2025-01-01" });
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const doc = (props.draft ?? props.published) as Doc | null;
  const match = MATCH[props.type];
  if (!doc || !match || !doc.language || (match === "group" && !doc.translationGroup)) return null;
  const target: Lang = doc.language === "sw" ? "en" : "sw";

  return {
    label: busy ? "Working…" : LABEL[target],
    title:
      "Opens the other-language version, or creates it with this one's dates, place and photos. Write the text yourself: no machine translation.",
    disabled: busy,
    onHandle: async () => {
      setBusy(true);
      try {
        const existing: string | null =
          match === "group"
            ? await client.fetch(
                `*[_type == $type && translationGroup == $group && language == $lang][0]._id`,
                {
                  type: props.type,
                  group: doc.translationGroup,
                  lang: target,
                },
              )
            : match === "page"
              ? await client.fetch(`*[_type == $type && language == $lang && key == $key][0]._id`, {
                  type: props.type,
                  lang: target,
                  key: doc.key ?? null,
                })
              : null;
        if (existing) {
          router.navigateIntent("edit", { id: existing.replace(/^drafts\./, ""), type: props.type });
          return;
        }
        // A story's focus area must be the one in the target language (same translation group).
        let focusAreaRef: string | undefined;
        const ref = (doc.focusArea as { _ref?: string } | undefined)?._ref;
        if (ref) {
          focusAreaRef =
            (await client.fetch(
              `*[_type == "focusArea" && language == $lang && translationGroup == *[_id == $ref][0].translationGroup][0]._id`,
              { lang: target, ref },
            )) ?? undefined;
        }
        // Pages have fixed IDs (one per language); everything else gets a new ID.
        const id =
          match === "page"
            ? pageId(props.type, target, typeof doc.key === "string" ? doc.key : undefined)
            : crypto.randomUUID();
        await client.createIfNotExists({
          _id: `drafts.${id}`,
          ...translationDraft(doc, target, focusAreaRef),
        } as never);
        router.navigateIntent("edit", { id, type: props.type });
      } finally {
        setBusy(false);
      }
    },
  };
};
createTranslationAction.displayName = "CreateTranslationAction";

/** Labels the open document "SW" or "EN" in the Studio. */
export const languageBadge: DocumentBadgeComponent = (props) => {
  const lang = ((props.draft ?? props.published) as Doc | null)?.language;
  if (lang !== "sw" && lang !== "en") return null;
  return {
    label: lang.toUpperCase(),
    title: lang === "sw" ? "Kiswahili" : "English",
    color: lang === "sw" ? "success" : "primary",
  };
};
