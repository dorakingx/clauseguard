import fs from "fs"; import postcss from "postcss";
const css = fs.readFileSync("src/app/globals.css", "utf8");
const src = ["src"].flatMap(function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(d + "/" + e.name) : /\.(tsx|ts)$/.test(e.name) ? [fs.readFileSync(d + "/" + e.name, "utf8")] : []); }).join("\n");
const DYN = ["sb-", "sb-l-", "st-", "trio-", "mark-", "clause-"];
const used = (c) => DYN.some((p) => c.startsWith(p)) || new RegExp(`[\\s"'\`{]${c.replace(/[-]/g, "\\-")}(?=[\\s"'\`}$])|\\b${c}\\b`).test(src);
const root = postcss.parse(css); let removed = 0; const dead = new Set();
root.walkRules((r) => {
  if (r.parent?.type === "atrule" && /keyframes/.test(r.parent.name)) return;
  const sels = r.selectors.filter((s) => { const cls = [...s.matchAll(/\.([A-Za-z][\w-]*)/g)].map((m) => m[1]); const d = cls.filter((c) => !used(c)); d.forEach((x) => dead.add(x)); return d.length === 0; });
  if (sels.length === 0) { r.remove(); removed++; } else if (sels.length < r.selectors.length) r.selectors = sels;
});
root.walkAtRules((a) => { if (a.nodes && a.nodes.length === 0) a.remove(); });
fs.writeFileSync("src/app/globals.css", root.toString());
console.log("removed rules:", removed, "dead classes:", [...dead].join(" "));
