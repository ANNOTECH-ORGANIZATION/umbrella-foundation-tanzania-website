#!/usr/bin/env node
/** Prints the key Lighthouse numbers per page (median run) after `lhci autorun`. */
import { readFileSync, existsSync } from "node:fs";

const DIR = ".lighthouseci/reports";
if (!existsSync(`${DIR}/manifest.json`)) process.exit(0);
const manifest = JSON.parse(readFileSync(`${DIR}/manifest.json`, "utf8"));
const rows = manifest
  .filter((m) => m.isRepresentativeRun)
  .map((m) => {
    const r = JSON.parse(readFileSync(m.jsonPath, "utf8"));
    const a = r.audits;
    const ms = (id) => `${Math.round(a[id].numericValue)} ms`;
    return {
      page: new URL(m.url).pathname,
      perf: r.categories.performance.score,
      a11y: r.categories.accessibility.score,
      seo: r.categories.seo.score,
      FCP: ms("first-contentful-paint"),
      LCP: ms("largest-contentful-paint"),
      TBT: ms("total-blocking-time"),
      CLS: a["cumulative-layout-shift"].numericValue.toFixed(3),
      KB: Math.round(a["total-byte-weight"].numericValue / 1024),
    };
  });
console.table(rows);
