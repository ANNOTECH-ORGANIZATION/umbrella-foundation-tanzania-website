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
