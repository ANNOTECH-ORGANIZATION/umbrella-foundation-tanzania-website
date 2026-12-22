// Admin edit forms: shrink photos in the browser before upload (at most 1200 px wide, WebP,
// plus an 800 px copy for lists and phones), so uploads are quick on mobile data and the
// website stays light. Without JavaScript the original photo is uploaded instead.
(() => {
  const shrink = (img, max) =>
    new Promise((resolve) => {
      const scale = Math.min(1, max / img.naturalWidth);
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(resolve, "image/webp", 0.78);
    });

  for (const input of document.querySelectorAll("input[data-resize]")) {
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      const small = input.closest("fieldset").querySelector("input[data-small]");
      if (!file || !small || typeof DataTransfer === "undefined") return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
        const [big, little] = await Promise.all([shrink(img, 1200), shrink(img, 800)]);
        if (!big || big.type !== "image/webp") return; // browser cannot make WebP: keep the original
        const name = file.name.replace(/\.\w+$/, "") + ".webp";
        const a = new DataTransfer();
        a.items.add(new File([big], name, { type: "image/webp" }));
        input.files = a.files;
        const b = new DataTransfer();
        b.items.add(new File([little], name, { type: "image/webp" }));
        small.files = b.files;
      } catch {
        // keep the original file
      } finally {
        URL.revokeObjectURL(url);
      }
    });
  }
})();

// Password fields: an eye button to show or hide what was typed.
(() => {
  const EYE =
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 4l16 16"/></svg>';
  for (const input of document.querySelectorAll('input[type="password"]')) {
    const wrap = document.createElement("span");
    wrap.className = "pw";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "eye";
    b.innerHTML = EYE;
    b.setAttribute("aria-label", "Show password / Onyesha nenosiri");
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      b.setAttribute("aria-pressed", String(show));
      b.setAttribute("aria-label", show ? "Hide password / Ficha nenosiri" : "Show password / Onyesha nenosiri");
      input.focus();
    });
    wrap.appendChild(b);
  }
  // Never send a shown password into the browser's form history.
  for (const form of document.querySelectorAll("form"))
    form.addEventListener("submit", () => {
      for (const i of form.querySelectorAll(".pw input")) i.type = "password";
    });
})();

// Menu: on phones it starts closed behind the "Menu" button.
(() => {
  const menu = document.querySelector("details.menu");
  if (!menu) return;
  const phone = window.matchMedia("(max-width: 56rem)");
  menu.open = !phone.matches;
  // On a computer the menu is always open (its button is hidden).
  phone.addEventListener("change", () => (menu.open = !phone.matches));
})();

// Long forms (stories): one step at a time, with Back / Next and the step list on top.
(() => {
  const list = document.querySelector(".stepper");
  if (!list) return;
  const steps = [...document.querySelectorAll("section.step")];
  const links = [...list.querySelectorAll("a[data-step]")];
  const key = "step:" + location.pathname;
  const show = (n, scroll) => {
    n = Math.min(Math.max(1, n), steps.length);
    steps.forEach((s, i) => (s.hidden = i !== n - 1));
    links.forEach((a, i) => {
      if (i === n - 1) a.setAttribute("aria-current", "step");
      else a.removeAttribute("aria-current");
      a.classList.toggle("past", i < n - 1);
    });
    try {
      sessionStorage.setItem(key, String(n));
    } catch {
      // private mode: fine
    }
    if (scroll) list.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  document.body.classList.add("stepped");
  for (const nav of document.querySelectorAll(".step-nav")) nav.hidden = false;
  for (const a of links)
    a.addEventListener("click", (e) => {
      e.preventDefault();
      show(Number(a.dataset.step), false);
    });
  for (const b of document.querySelectorAll("button[data-go]"))
    b.addEventListener("click", () => show(Number(b.dataset.go), true));
  let start = Number((location.hash.match(/^#step-(\d)$/) || [])[1]) || 0;
  if (!start)
    try {
      start = Number(sessionStorage.getItem(key)) || 1;
    } catch {
      start = 1;
    }
  show(start, false);
})();
