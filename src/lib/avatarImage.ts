import sharp from "sharp";

const MAX_BYTES = 8 * 1024 * 1024;

function kind(bytes: Buffer): "jpeg" | "png" | "webp" | "gif" | "heic" | "" {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (bytes.length >= 6 && (bytes.toString("ascii", 0, 6) === "GIF87a" || bytes.toString("ascii", 0, 6) === "GIF89a")) return "gif";
  if (bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp") {
    const brand = bytes.toString("ascii", 8, 12);
    if (brand === "heic" || brand === "heif" || brand === "mif1" || brand === "msf1") return "heic";
  }
  return "";
}

export async function compressAvatar(input: Buffer): Promise<string> {
  if (!input.length || input.length > MAX_BYTES) throw new Error("Choose a smaller photo");
  if (!kind(input)) throw new Error("Use a photo");
  const jpeg = await sharp(input, { failOn: "none" })
    .rotate()
    .resize(96, 96, { fit: "cover" })
    .jpeg({ quality: 72, mozjpeg: true })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}
