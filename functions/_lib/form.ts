/** Draws the edit form for a content type and reads a posted form back into a document. */
import { html, raw, type Raw } from "./html";
import { storeImage, type MediaEnv } from "./media";
import { slugify, type Doc, type Field, type Img, type TypeDef } from "./types";

export interface RefOption {
  value: string;
  label: string;
}
export type Refs = Partial<Record<"focusArea" | "location", RefOption[]>>;

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const id = (f: Field, suffix = "") => `f_${f.name}${suffix}`;

/** Thumbnail address of a stored photo (the small copy, or the photo itself). */
export const thumb = (key: string) => `/media/${key.replace(/\.(jpg|png|webp)$/, "-800.$1")}`;

const RICH_HELP =
  "Leave an empty line between paragraphs. Start a line with ## for a heading. _Like this_ for italics.";

function help(f: Field) {
  return f.help ? html`<small class="muted" id="${id(f, "_help")}">${f.help}</small>` : "";
}

function imageInputs(name: string, img: Img | null, label: string, required: boolean): Raw {
  return html`<fieldset class="img">
    <legend>${label}${required ? " *" : ""}</legend>
    ${img?.key ? html`<img src="${thumb(img.key)}" alt="" width="160" />` : ""}
    <label
      >${img?.key ? "Replace with another photo" : "Choose a photo"}
      <input type="file" name="${name}__file" accept="image/jpeg,image/png,image/webp" data-resize
    /></label>
    <input type="file" name="${name}__small" hidden data-small />
    <label
      >Describe the photo for someone who cannot see it (alt text) / Elezea picha
      <input name="${name}__alt" value="${img?.alt ?? ""}" maxlength="200" />
    </label>
    <label
      >Caption (optional) / Maelezo mafupi
      <input name="${name}__caption" value="${img?.caption ?? ""}" maxlength="200"
    /></label>
    ${
      img?.key
        ? html`<input type="hidden" name="${name}__key" value="${img.key}" /><input
              type="hidden"
              name="${name}__w"
              value="${str(img.width)}"
            /><input type="hidden" name="${name}__h" value="${str(img.height)}" /><input
              type="hidden"
              name="${name}__b"
              value="${str(img.bytes)}"
            />
            <label class="confirm"
              ><input type="checkbox" name="${name}__remove" value="yes" /> Remove this photo / Ondoa
              picha</label
            >`
        : ""
    }
  </fieldset>`;
}

/** Short name of a field, as the publish checks write it ("Main photo: required."). */
const shortName = (f: Field) => f.label.split(" / ")[0]!.replace(/\s*\(.*\)$/, "");

/**
 * The form. A type with steps is drawn as numbered sections with a step list on top; the
 * admin script then shows one step at a time (without JavaScript all steps show, one below
 * the other, and the step list jumps to each).
 */
export function renderFields(def: TypeDef, d: Doc, refs: Refs, problems: string[] = []): Raw {
  if (!def.steps) return html`${def.fields.map((f) => renderField(f, d, refs))}`;
  const byName = new Map(def.fields.map((f) => [f.name, f]));
  const steps = def.steps.map(([title, names], i) => {
    const fields = names.map((n) => byName.get(n)!).filter(Boolean);
    const todo = problems.filter((p) => fields.some((f) => p.includes(shortName(f)))).length;
    return { n: i + 1, title, fields, todo };
  });
  return html`<ol class="stepper" aria-label="Steps / Hatua">
      ${steps.map(
        (s) =>
          html`<li>
            <a href="#step-${s.n}" data-step="${s.n}"
              ><span class="step-n" aria-hidden="true">${s.n}</span
              ><span class="step-t"
                ><span>${s.title.split(" / ")[0]}</span
                ><small class="${s.todo ? "n-todo" : "n-ok"}"
                  >${s.todo ? `${s.todo} to do` : "Complete ✓"}</small
                ></span
              ></a
            >
          </li>`,
      )}
    </ol>
    ${steps.map(
      (s) =>
        html`<section class="step" id="step-${s.n}" aria-labelledby="step-${s.n}-h">
          <h2 class="step-h" id="step-${s.n}-h">
            <span class="sr">Step ${s.n} of ${steps.length}: </span>${s.title}
          </h2>
          ${s.fields.map((f) => renderField(f, d, refs))}
          <div class="step-nav" hidden>
            ${s.n > 1 ? html`<button type="button" class="secondary" data-go="${s.n - 1}">← Back / Rudi</button>` : ""}
            ${s.n < steps.length ? html`<button type="button" class="secondary" data-go="${s.n + 1}">Next / Endelea →</button>` : ""}
          </div>
        </section>`,
    )}`;
}

function renderField(f: Field, d: Doc, refs: Refs): Raw | string {
  {
    const v = d[f.name];
    const req = "required" in f && f.required ? " *" : "";
    const describedBy = f.help ? id(f, "_help") : null;
    switch (f.kind) {
      case "text":
      case "url":
      case "slug":
        return html`<label
          >${f.label}${req}
          <input
            name="${id(f)}"
            type="${f.kind === "url" ? "url" : "text"}"
            value="${str(v)}"
            ${raw("max" in f && f.max ? ` maxlength="${f.max}"` : "")}${raw(describedBy ? ` aria-describedby="${describedBy}"` : "")}${raw(f.kind === "slug" ? ' placeholder="made from the title when you save"' : "")}
          />
          ${help(f)}</label
        >`;
      case "date":
        return html`<label
          >${f.label}${req}<input type="date" name="${id(f)}" value="${str(v)}" />${help(f)}</label
        >`;
      case "number":
        return html`<label
          >${f.label}${req}<input type="number" name="${id(f)}" value="${str(v)}" step="1" />${help(f)}</label
        >`;
      case "textarea":
      case "lines":
      case "rich": {
        const text = f.kind === "lines" ? ((v as string[] | undefined) ?? []).join("\n") : str(v);
        const rows = f.kind === "rich" ? 12 : 4;
        return html`<label
          >${f.label}${req}
          <textarea name="${id(f)}" rows="${rows}" ${raw("max" in f && f.max ? ` maxlength="${f.max}"` : "")}>
${text}</textarea>
          ${f.kind === "rich" ? html`<small class="muted">${RICH_HELP}</small>` : ""}${help(f)}</label
        >`;
      }
      case "check":
        return html`<label class="check"
            ><input type="checkbox" name="${id(f)}" value="yes" ${raw(v === true ? " checked" : "")} />
            ${f.label}</label
          >${help(f)}`;
      case "select":
        return f.radio
          ? html`<fieldset>
              <legend>${f.label}${req}</legend>
              ${f.options.map(
                ([val, label]) =>
                  html`<label class="check"
                    ><input
                      type="radio"
                      name="${id(f)}"
                      value="${val}"
                      ${raw(str(v) === val ? " checked" : "")}
                    />
                    ${label}</label
                  >`,
              )}
            </fieldset>`
          : html`<label
              >${f.label}${req}<select name="${id(f)}">
                <option value=""></option>
                ${f.options.map(
                  ([val, label]) =>
                    html`<option value="${val}" ${raw(str(v) === val ? " selected" : "")}>${label}</option>`,
                )}
              </select></label
            >`;
      case "ref":
        return html`<label
          >${f.label}${req}<select name="${id(f)}">
            <option value=""></option>
            ${(refs[f.to] ?? []).map(
              (o) =>
                html`<option value="${o.value}" ${raw(str(v) === o.value ? " selected" : "")}>
                  ${o.label}
                </option>`,
            )}</select
          >${help(f)}</label
        >`;
      case "image":
        return imageInputs(id(f), (v as Img | null) ?? null, f.label, !!f.required);
      case "gallery": {
        const items = (v as Img[] | undefined) ?? [];
        const free = Math.min(2, f.max - items.length);
        return html`<fieldset>
          <legend>${f.label}</legend>
          ${items.map((img, i) => imageInputs(`${id(f)}_${i}`, img, `Photo ${i + 1}`, false))}
          ${Array.from({ length: free }, (_, k) => imageInputs(`${id(f)}_${items.length + k}`, null, `New photo ${items.length + k + 1}`, false))}
          ${free === 0 ? html`<p class="muted">The gallery is full (${f.max} photos). Remove one to add another.</p>` : ""}
        </fieldset>`;
      }
    }
  }
  return "";
}

const text = (fd: FormData, name: string, max = 20000) =>
  String(fd.get(name) ?? "")
    .replace(/\r\n?/g, "\n")
    .trim()
    .slice(0, max);

async function readImage(
  env: MediaEnv,
  fd: FormData,
  name: string,
  errors: string[],
  label: string,
): Promise<Img | null> {
  const alt = text(fd, `${name}__alt`, 200);
  const caption = text(fd, `${name}__caption`, 200);
  const file = fd.get(`${name}__file`);
  if (file instanceof File && file.size > 0) {
    const small = fd.get(`${name}__small`);
    const stored = await storeImage(env, file, small instanceof File ? small : null);
    if ("error" in stored) {
      errors.push(`${label}: ${stored.error}`);
    } else {
      return {
        key: stored.key,
        alt,
        ...(caption ? { caption } : {}),
        width: stored.width,
        height: stored.height,
        bytes: stored.bytes,
      };
    }
  }
  const key = text(fd, `${name}__key`, 200);
  if (!key || fd.get(`${name}__remove`) === "yes") return null;
  if (!/^img\/\d{4}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(key)) return null;
  const w = Number(fd.get(`${name}__w`)) || undefined;
  const h = Number(fd.get(`${name}__h`)) || undefined;
  const bytes = Number(fd.get(`${name}__b`)) || undefined;
  return {
    key,
    alt,
    ...(caption ? { caption } : {}),
    ...(w && h ? { width: w, height: h } : {}),
    ...(bytes ? { bytes } : {}),
  };
}

/** Reads the posted form into a new version of the document. Upload problems go in `errors`. */
export async function readFields(
  env: MediaEnv,
  def: TypeDef,
  fd: FormData,
  old: Doc,
): Promise<{ doc: Doc; errors: string[] }> {
  const doc: Doc = { ...old };
  const errors: string[] = [];
  for (const f of def.fields) {
    const name = id(f);
    switch (f.kind) {
      case "text":
      case "url":
      case "textarea":
      case "rich":
      case "date":
        doc[f.name] = text(fd, name);
        break;
      case "slug":
        doc[f.name] = slugify(text(fd, name) || text(fd, `f_${f.from}`));
        break;
      case "number": {
        const n = text(fd, name);
        doc[f.name] = n === "" || !Number.isFinite(Number(n)) ? null : Math.round(Number(n));
        break;
      }
      case "lines":
        doc[f.name] = text(fd, name)
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        break;
      case "check":
        doc[f.name] = fd.get(name) === "yes";
        break;
      case "select": {
        const val = text(fd, name);
        doc[f.name] = f.options.some(([o]) => o === val) ? val : "";
        break;
      }
      case "ref":
        doc[f.name] = text(fd, name, 100);
        break;
      case "image":
        doc[f.name] = await readImage(env, fd, name, errors, f.label.split(" / ")[0]!);
        break;
      case "gallery": {
        const items: Img[] = [];
        for (let i = 0; i < f.max + 2 && items.length < f.max; i++) {
          const img = await readImage(env, fd, `${name}_${i}`, errors, `Photo ${i + 1}`);
          if (img) items.push(img);
        }
        doc[f.name] = items;
        break;
      }
    }
  }
  return { doc, errors };
}
