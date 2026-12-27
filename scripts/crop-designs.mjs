import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SOURCE = process.argv[2] || "/tmp/rot-approved";
const OUT = path.resolve("public/designs");

const SHEETS = [
  {
    file: "01-january-dune-werwulf-debut-modern-times.jpg",
    cards: [
      ["spice-emperor", 30, 56, 688, 277],
      ["moon-howl", 30, 379, 688, 587],
      ["opening-night", 27, 693, 688, 892],
      ["gear-walker", 30, 993, 688, 1191],
    ],
  },
  {
    file: "02-january-office-space-wall-e-forbidden-planet-iron-giant.jpg",
    cards: [
      ["red-stapler", 21, 52, 704, 284],
      ["last-sprout", 21, 372, 703, 603],
      ["planet-x", 18, 693, 703, 909],
      ["iron-giant", 25, 988, 703, 1203],
    ],
  },
  {
    file: "03-january-star-trek-terminator-robocop-social-network.jpg",
    cards: [
      ["first-contact", 21, 46, 690, 281],
      ["chrome-hunter", 23, 369, 690, 591],
      ["prime-directive", 34, 691, 690, 905],
      ["network-king", 29, 970, 690, 1199],
    ],
  },
  {
    file: "04-january-suspiria-rocky-horror-blade-runner-ghost-in-the-shell.jpg",
    cards: [
      ["red-dance", 23, 59, 691, 271],
      ["time-warp", 23, 381, 691, 589],
      ["neon-rain", 23, 696, 691, 896],
      ["ghost-code", 23, 995, 691, 1192],
    ],
  },
  {
    file: "05-january-hackers-big-hero-6-wild-robot-2001.jpg",
    cards: [
      ["hack-the-planet", 21, 58, 696, 274],
      ["big-hero", 21, 387, 696, 583],
      ["wild-robot", 21, 694, 695, 890],
      ["star-gate", 21, 990, 695, 1188],
    ],
  },
  {
    file: "06-monthly-rewards-winter-wonderland-ok-computer-clean.jpg",
    monthly: true,
    cards: [
      ["winter-wonderland", 17, 189, 703, 535],
      ["ok-computer", 16, 718, 703, 1045],
    ],
  },
];

fs.mkdirSync(path.join(OUT, "cards"), { recursive: true });
fs.mkdirSync(path.join(OUT, "emblems"), { recursive: true });

for (const sheet of SHEETS) {
  const input = path.join(SOURCE, sheet.file);
  for (const [id, x0, y0, x1, y1] of sheet.cards) {
    const width = x1 - x0 + 1;
    const height = y1 - y0 + 1;
    const card = sharp(input).extract({ left: x0, top: y0, width, height });
    await card.clone().webp({ quality: 74 }).toFile(path.join(OUT, "cards", `${id}.webp`));
    const emblemWidth = Math.round(width * (sheet.monthly ? 0.335 : 0.285));
    await sharp(input)
      .extract({ left: x0, top: y0, width: emblemWidth, height })
      .webp({ quality: 76 })
      .toFile(path.join(OUT, "emblems", `${id}.webp`));
  }
}

const files = fs.readdirSync(path.join(OUT, "cards"));
console.log(`cards ${files.length}`);
