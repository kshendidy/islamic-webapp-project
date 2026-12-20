import type { CreativeVerse } from "./creative-verse";

export function wrapCardText(text: string, width: number, measure: (text: string) => number): string[] {
  const words = text.trim().split(/\s+/u);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (measure(word) > width) throw new Error("A word is too wide for the card.");
    const candidate = line ? `${line} ${word}` : word;
    if (line && measure(candidate) > width) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderVerseCard(verse: CreativeVerse): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable.");
  const arabicFont = getComputedStyle(document.documentElement).getPropertyValue("--font-amiri").trim() || "serif";
  await document.fonts.ready;
  await document.fonts.load(`64px ${arabicFont}`, verse.arabic);

  let arabicSize = 64;
  context.font = `${arabicSize}px ${arabicFont}`;
  while (verse.arabic.split(/\s+/u).some((word) => context.measureText(word).width > 900) && arabicSize > 24) {
    arabicSize -= 2;
    context.font = `${arabicSize}px ${arabicFont}`;
  }
  const arabicLines = wrapCardText(verse.arabic, 900, (text) => context.measureText(text).width);
  context.font = "30px sans-serif";
  const translationLines = wrapCardText(verse.translation, 870, (text) => context.measureText(text).width);
  const arabicLineHeight = Math.ceil(arabicSize * 2.2);
  const arabicBottom = 230 + arabicLines.length * arabicLineHeight;
  const translationStart = arabicBottom + 75;
  canvas.height = Math.max(1080, translationStart + translationLines.length * 52 + 180);
  if (canvas.height > 16000) throw new Error("This verse is too long to export on this device.");

  const background = context.createLinearGradient(0, 0, 1080, canvas.height);
  background.addColorStop(0, "#102e2b");
  background.addColorStop(1, "#071719");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#d4af63";
  context.lineWidth = 3;
  context.strokeRect(35, 35, 1010, canvas.height - 70);
  context.lineWidth = 1;
  context.strokeRect(48, 48, 984, canvas.height - 96);
  context.textAlign = "center";
  context.fillStyle = "#e8d095";
  context.font = "42px serif";
  context.fillText("۞", 540, 130);
  context.font = "20px sans-serif";
  context.fillText("QURAN EXPLORER", 540, 175);
  context.fillStyle = "#fff8e9";
  context.direction = "rtl";
  context.font = `${arabicSize}px ${arabicFont}`;
  arabicLines.forEach((line, index) => context.fillText(line, 540, 230 + index * arabicLineHeight + arabicSize));
  context.direction = "ltr";
  context.font = "30px sans-serif";
  context.fillStyle = "#ede6d7";
  translationLines.forEach((line, index) => context.fillText(line, 540, translationStart + index * 52));
  context.font = "24px sans-serif";
  context.fillStyle = "#e8d095";
  context.fillText(`Quran ${verse.surah}:${verse.ayah} · Translation: M. Pickthall`, 540, canvas.height - 100);
  context.font = "20px sans-serif";
  context.fillText("Arabic text and translation via AlQuran Cloud", 540, canvas.height - 70);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not export the card.")), "image/png");
  });
}
