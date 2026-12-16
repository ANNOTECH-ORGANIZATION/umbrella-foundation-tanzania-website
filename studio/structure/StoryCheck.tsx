/**
 * "Ready to publish?" tab on every story: the checklist (studio/lib/storyChecklist.ts) and
 * the fact box as the website shows it. Reads the draft while there is one.
 */
import { readyToPublish, storyChecklist, type StoryDraft } from "../lib/storyChecklist";

interface Props {
  document: { displayed: StoryDraft & { language?: string }; draft?: unknown };
}

const box: React.CSSProperties = {
  border: "1px solid #d8dde6",
  borderRadius: 8,
  padding: "1rem 1.2rem",
  margin: "0 0 1.2rem",
};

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
