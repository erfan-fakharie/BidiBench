import { build } from "esbuild";
import { writeFileSync } from "node:fs";
await build({
  entryPoints: ["src/index.ts"],
  bundle: true,
  format: "esm",
  outfile: "dist/index.js",
});
await build({
  entryPoints: ["src/fixture.ts", "src/monaco.ts"],
  globalName: "fixture",
  bundle: true,
  minify: true,
  loader: { ".ttf": "dataurl" },
  outdir: "dist",
});
for (const key of ["fixture", "monaco"])
  writeFileSync(
    "dist/" + key + ".html",
    `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${key}.css"><style>main{width:850px;min-height:180px}main [contenteditable=true],main[contenteditable=true]{font:20px/2 sans-serif;min-height:120px}</style><main></main><script src="${key}.js"></script>`,
  );
