import { build } from "esbuild";
import fs from "node:fs";
const bundle = await build({
  entryPoints: ["src/game.js"],
  bundle: true,
  define: {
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
