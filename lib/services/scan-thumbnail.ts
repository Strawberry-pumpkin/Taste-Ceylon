// Scan photos are kept as small JPEG thumbnails (about 15-30 KB): enough for a 160 px card
// on a 2x screen, small enough to store and load quickly.

const THUMB_SIDE = 360;
const THUMB_QUALITY = 0.72;

/** Downscale so the short side is 360 px (never upscale) and encode as JPEG. Browser only. */
export async function toThumbnail(photo: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(photo, { imageOrientation: "from-image" });
  const scale = Math.min(1, THUMB_SIDE / Math.min(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the photo"))),
      "image/jpeg",
      THUMB_QUALITY,
    ),
  );
}
