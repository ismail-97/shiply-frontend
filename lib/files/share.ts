/** Chrome refuses more than 10 files or 50 MB in one share. */
const MOST_FILES = 10;
const MOST_BYTES = 45 * 1024 * 1024;

let supported: boolean | undefined;

/** Whether this device can hand pictures to another app, such as WhatsApp. */
export function canSharePictures(): boolean {
  supported ??=
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [new File(["x"], "x.png", { type: "image/png" })] });
  return supported;
}

/** The first of the pictures that fit in one share. */
export function nextShare<T extends { size: number }>(pictures: T[]): T[] {
  let bytes = 0;
  const end = pictures.findIndex((p, i) => {
    bytes += p.size;
    return i === MOST_FILES || (i > 0 && bytes > MOST_BYTES);
  });
  return end < 0 ? pictures : pictures.slice(0, end);
}
