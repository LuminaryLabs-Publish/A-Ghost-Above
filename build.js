import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
const engineExports = JSON.parse(fs.readFileSync("../NexusEngine/package.json","utf8")).exports;
const bundle = await build({
  plugins: [{
    name: "core-exports",
    setup(b) {
      b.onResolve({filter:/^nexusengine\//}, ({path:id}) => {
        const entry=engineExports[id.replace(/^nexusengine/,".")];
        if(typeof entry!=="string")throw Error("Missing Engine export "+id);
        return {path:path.resolve("../NexusEngine",entry)};
      });
    }
  }],
  entryPoints: ["src/game.js"],
  bundle: true,
  define: {
    LARK_SOURCE: JSON.stringify(fs.readFileSync("content/lark.nexus","utf8")),
    KESTREL_SOURCE: JSON.stringify(fs.readFileSync("content/kestrel.nexus", "utf8")),
    THREADWATER_SOURCE: JSON.stringify(
      fs.readFileSync("content/threadwater.nexus", "utf8"),
    ),
  },
  minify: true,
  write: false,
  alias: { kits: "../NexusFactory-Kits/src", engine: "../NexusEngine/src" },
});
fs.writeFileSync(
  "index.html",
  fs
    .readFileSync("src/page.html", "utf8")
    .replace("/*GAME*/", () => bundle.outputFiles[0].text),
);
