/**
 * Launch readiness report: everything in this repository that still waits on the foundation.
 *
 *   pnpm readiness            print the report (Markdown)
 *   pnpm readiness --strict   also exit 1 while anything blocks launch
 *
 * It reads the same config the site is built from (facts, payment details, contacts) and the
 * seed content, and collects every [OPEN Qnn] marker in the code. Account setup (domain,
 * Resend, Turnstile, Sanity) is not visible from here: see docs/08 §2 and §3.
 * Questions are numbered as in docs/reference/foundation-questionnaire-answers.md.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SCAN = ["src", "functions", "studio/schemaTypes", "studio/structure", "studio/actions"];
const EXT = /\.(ts|mjs|astro)$/;

/** `[OPEN Q2]`, `[OPEN Q26, Q29]` or `[Q31, Q32]` inside a comment → the question numbers. */
export function questionRefs(line) {
  const out = [];
  for (const m of line.matchAll(/\[(?:OPEN )?(Q\d+(?:\s*,\s*Q\d+)*)[^\]]*\]/g))
    for (const q of m[1].split(",")) out.push(q.trim());
  return out;
}

/** Every marker in the code, as { q, file, line, text }. */
export function openMarkers(root = ROOT) {
  const found = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (EXT.test(name))
        readFileSync(p, "utf8")
          .split("\n")
          .forEach((text, i) => {
            for (const q of questionRefs(text))
              found.push({ q, file: relative(root, p), line: i + 1, text: text.trim() });
          });
    }
  };
  for (const d of SCAN) walk(join(root, d));
  return found;
}

/** Every object marked `placeholder: true` in a content tree, e.g. `stories[0] "Haji…"`. */
export function placeholderPaths(value, path = "") {
  if (!value || typeof value !== "object") return [];
  const name = value.title ?? value.name;
  const label = (path || "(root)") + (typeof name === "string" && name ? ` "${name}"` : "");
  const here = value.placeholder === true ? [label] : [];
  const kids = Object.entries(value).flatMap(([k, v]) =>
    placeholderPaths(v, Array.isArray(value) ? `${path}[${k}]` : path ? `${path}.${k}` : k),
  );
  return [...here, ...kids];
}

/** All blockers, grouped into sections. Each item: { what, why, q? }. */
export async function collect() {
  const { facts } = await import("../src/config/facts.ts");
  const { donation, verificationProblems } = await import("../src/config/donation.ts");
  const { site } = await import("../src/config/site.ts");
  const { seedContent } = await import("../src/content-seed/seed.ts");
  const { linkProblem } = await import("../studio/lib/links.ts");
  const markers = openMarkers();
  const src = (f) => readFileSync(join(ROOT, f), "utf8").split("\n");
  // The questions marked next to one item: from the first line matching `pattern` to `span`
  // lines below it (comments sit on the same line or just inside the object).
  const qNear = (file, pattern, span = 3) => {
    const at = src(file).findIndex((l) => pattern.test(l)) + 1;
    if (!at) return [];
    const near = markers.filter((m) => m.file === file && m.line >= at && m.line <= at + span);
    return [...new Set(near.map((m) => m.q))];
  };

  const payment = donation.channels.flatMap((ch) =>
    verificationProblems(ch).map((why) => ({
      what: `M-Pesa ${ch.number}`,
      why,
      q: qNear(
        "src/config/donation.ts",
        why.startsWith("number") ? /^\s*number: "/ : /^\s*verifiedOn: (null|")/,
        1,
      ),
    })),
  );
  const factItems = facts
    .filter((f) => !f.verified || !f.proofUrl || linkProblem(f.proofUrl))
    .map((f) => ({
      what: `Trust strip: ${f.label.en}`,
      why: !f.verified
        ? "not verified (hidden on the site)"
        : !f.proofUrl
          ? "no proof link (hidden on the site)"
          : `proof link is not one post: ${linkProblem(f.proofUrl)}`,
      q: qNear("src/config/facts.ts", new RegExp(`^\\s*id: "${f.id}",`)),
    }));
  const contacts = [
    ...Object.entries(site.contact)
      .filter(([, c]) => !c.verified)
      .map(([k, c]) => ({
        what: `Contact: ${k}`,
        why: (c.display ?? c.address) ? `"${c.display ?? c.address}" not confirmed` : "missing",
        q: qNear("src/config/site.ts", new RegExp(`^\\s*${k}:`), 0),
      })),
    ...(site.founder.verified
      ? []
      : [
          {
            what: "Founder's name",
            why: `"${site.founder.name}" spelling not confirmed`,
            q: qNear("src/config/site.ts", /^\s*founder:/),
          },
        ]),
  ];
  const seed = ["sw", "en"].flatMap((lang) =>
    placeholderPaths(seedContent(lang)).map((p) => ({
      what: `${lang}: ${p}`,
      why: "placeholder in seed content",
    })),
  );

  return {
    sections: [
      { title: "Payment details (the build refuses to go live without these)", items: payment },
      { title: "Facts on the trust strip", items: factItems },
      { title: "Contacts and names", items: contacts },
      {
        title: "Seed content still marked placeholder (only matters if Sanity is not used for it)",
        items: seed,
      },
    ],
    markers,
  };
}

export function render({ sections, markers }) {
  const out = ["# Launch readiness", ""];
  const blocking = sections.slice(0, 3).reduce((n, s) => n + s.items.length, 0);
  out.push(
    blocking
      ? `**Not ready: ${blocking} item(s) wait on the foundation.**`
      : "**Ready from the code side.** Check the accounts in docs/08 §2–§3.",
    "",
  );
  for (const s of sections) {
    out.push(`## ${s.title}`, "");
    if (!s.items.length) out.push("Nothing open.", "");
    else {
      for (const i of s.items) out.push(`- ${i.what}: ${i.why}${i.q?.length ? ` (${i.q.join(", ")})` : ""}`);
      out.push("");
    }
  }
  const byQ = new Map();
  for (const m of markers) byQ.set(m.q, [...(byQ.get(m.q) ?? []), m]);
  const qs = [...byQ.keys()].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  out.push("## Open questions referenced in the code", "");
  if (!qs.length) out.push("None.", "");
  for (const q of qs)
    out.push(
      `- **${q}**: ${byQ
        .get(q)
        .map((m) => `${m.file}:${m.line}`)
        .join(", ")}`,
    );
  out.push("");
  return { text: out.join("\n"), blocking };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { text, blocking } = render(await collect());
  console.log(text);
  if (process.argv.includes("--strict") && blocking) process.exit(1);
}
