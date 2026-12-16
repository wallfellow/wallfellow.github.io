// Make a Wallfellow playlist cover.
// node cover.js --style classic|holly|festive --kicker "Wallfellow" --title "January" --out cover
// Writes cover.svg, cover.png (1024, for the repo) and cover.jpg (1024, under Spotify's 256 KB limit).
const fs = require("fs");
const { execFileSync } = require("child_process");
const { svg, christmasCover, classicCover } = require("./gen.js");

const arg = (k, d) => {
  const i = process.argv.indexOf("--" + k);
  return i > -1 ? process.argv[i + 1] : d;
};
const style = arg("style", "classic");
const kicker = arg("kicker", "Wallfellow");
const title = arg("title");
const out = arg("out", "cover");
if (!title) throw new Error("--title is required");

const body =
  style === "holly" ? christmasCover("a", kicker, title)
  : style === "festive" ? christmasCover("ab", kicker, title)
  : classicCover(kicker, title);
fs.writeFileSync(out + ".svg", svg(1024, 1024, body));
execFileSync("rsvg-convert", [out + ".svg", "-o", out + ".png"]);
execFileSync("convert", [out + ".png", "-quality", "90", out + ".jpg"]);
console.log([out + ".svg", out + ".png", out + ".jpg"].join("\n"));
