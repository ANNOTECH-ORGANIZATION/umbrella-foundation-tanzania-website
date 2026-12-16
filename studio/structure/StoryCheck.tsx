/**
 * "Ready to publish?" tab on every story: the checklist (studio/lib/storyChecklist.ts) and
 * the fact box as the website shows it. Reads the draft while there is one.
 */
import { useEffect, useState } from "react";
import { useClient } from "sanity";
import { useRouter } from "sanity/router";
import {
  otherVersion,
  readyToPublish,
  storyChecklist,
  type StoryDraft,
  type Version,
} from "../lib/storyChecklist";

interface Props {
  document: { displayed: StoryDraft & { language?: string; translationGroup?: string }; draft?: unknown };
}

const box: React.CSSProperties = {
  border: "1px solid #d8dde6",
  borderRadius: 8,
  padding: "1rem 1.2rem",
  margin: "0 0 1.2rem",
};

/** Looks up the other language's version (same translation group) and offers to open it. */
function OtherVersion({ lang, group }: { lang?: string; group?: string }) {
  const client = useClient({ apiVersion: "2025-01-01" });
  const router = useRouter();
  const [found, setFound] = useState<Version[] | null>(null);
  useEffect(() => {
    if (!group) return;
    let live = true;
    client
      .fetch<Version[]>(
        `*[_type == "story" && translationGroup == $group && language != $lang]{ _id, title, language }`,
        { group, lang: lang ?? "sw" },
      )
      .then((list) => live && setFound(list))
      .catch(() => live && setFound([]));
    return () => {
      live = false;
    };
  }, [client, group, lang]);
  if (!group || !found) return null;
  const v = otherVersion(lang, found);
  return (
    <div style={{ ...box, background: v.state === "published" ? "#f4f7fb" : "#fffaf0" }}>
      <span aria-hidden="true">{v.state === "published" ? "✓ " : "• "}</span>
      {v.text}{" "}
      {v.id && (
        <button
          type="button"
          onClick={() => router.navigateIntent("edit", { id: v.id!, type: "story" })}
          style={{
            marginLeft: ".3rem",
            padding: ".2rem .7rem",
            borderRadius: 6,
            border: "1px solid #8a94a6",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Open the {v.name} version
        </button>
      )}
    </div>
  );
}

export function StoryCheck({ document }: Props) {
  const d = document.displayed;
  const checks = storyChecklist(d);
  const ready = readyToPublish(checks);
  const fact = (label: string, value?: string) => (
    <div style={{ margin: "0 0 .6rem" }}>
      <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "#5b6577" }}>
        {label}
      </div>
      <div>{value?.trim() || <em style={{ color: "#a33" }}>missing</em>}</div>
    </div>
  );
  return (
    <div style={{ padding: "1.2rem", maxWidth: 720, fontSize: 15, lineHeight: 1.5 }}>
      <div
        role="status"
        style={{
          ...box,
          background: ready ? "#e8f5ec" : "#fff4e5",
          borderColor: ready ? "#1f7a3d" : "#c46a00",
        }}
      >
        <strong>{ready ? "Ready to publish." : "Not ready to publish yet."}</strong>{" "}
        {ready ? "Everything the website needs is here." : "Fix the items marked ✗ below before you publish."}
        {document.draft ? " (Checking the unpublished draft.)" : ""}
      </div>

      <ul style={{ listStyle: "none", padding: 0, margin: "0 0 1.5rem" }}>
        {checks.map((c) => (
          <li key={c.label} style={{ display: "flex", gap: ".6rem", margin: "0 0 .5rem" }}>
            <span aria-hidden="true" style={{ color: c.ok ? "#1f7a3d" : c.required ? "#b3261e" : "#8a5a00" }}>
              {c.ok ? "✓" : c.required ? "✗" : "•"}
            </span>
            <span>
              {c.label}
              {!c.ok && c.fix && <div style={{ color: "#5b6577", fontSize: 14 }}>{c.fix}</div>}
            </span>
          </li>
        ))}
      </ul>

      <h3 style={{ fontSize: 16, margin: "0 0 .6rem" }}>Other language</h3>
      <OtherVersion lang={d.language} group={d.translationGroup} />

      <h3 style={{ fontSize: 16, margin: "0 0 .6rem" }}>On the website</h3>
      <div style={box}>
        <div style={{ fontSize: 20, fontWeight: 700, margin: "0 0 .4rem" }}>
          {d.title || <em>Untitled</em>}
        </div>
        <p style={{ margin: "0 0 1rem", color: "#3b4456" }}>{d.summary}</p>
        {fact("When", d.date)}
        {fact("What was done", d.whatWasDone)}
        {fact("Who funded it", d.fundedBy)}
        {fact("Outcome", d.outcome)}
      </div>
    </div>
  );
}
