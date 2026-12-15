import type { DefaultDocumentNodeResolver, StructureResolver } from "sanity/structure";
import { StoryCheck } from "./StoryCheck";
import { LANGS, PAGES, pageId, templateId } from "./pages";

const LANG_TITLE = { sw: "Kiswahili", en: "English" } as const;

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.documentTypeListItem("story").title("Stories / Hadithi"),
      S.documentTypeListItem("siteNotice").title("Site notice / Tangazo"),
      S.divider(),
      S.listItem()
        .title("Pages / Kurasa")
        .child(
          S.list()
            .title("Pages")
            .items(
              PAGES.map((p) =>
                S.listItem()
                  .title(p.title)
                  .child(
                    S.list()
                      .title(p.title)
                      .items(
                        LANGS.map((lang) =>
                          S.listItem()
                            .title(LANG_TITLE[lang])
                            .id(pageId(p.type, lang, "key" in p ? p.key : undefined))
                            .child(
                              S.document()
                                .schemaType(p.type)
                                .documentId(pageId(p.type, lang, "key" in p ? p.key : undefined))
                                .initialValueTemplate(templateId(p.type, lang)),
                            ),
                        ),
                      ),
                  ),
              ),
            ),
        ),
      S.divider(),
      S.documentTypeListItem("timelineEvent").title("Timeline"),
      S.documentTypeListItem("focusArea").title("Focus areas"),
      S.documentTypeListItem("location").title("Places"),
      S.documentTypeListItem("teamMember").title("Team"),
      S.documentTypeListItem("partner").title("Partners"),
    ]);

/** Stories open with two tabs: the editor and "Ready to publish?" (docs/09). */
export const defaultDocumentNode: DefaultDocumentNodeResolver = (S, { schemaType }) =>
  schemaType === "story"
    ? S.document().views([
        S.view.form().title("Edit"),
        S.view.component(StoryCheck).title("Ready to publish?"),
      ])
    : S.document();
