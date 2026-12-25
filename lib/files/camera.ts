const LONGEST_SIDE = 2048;
const QUALITY = 0.85;

/**
 * A photo from a phone camera is often 5 to 12 MB. Scaled to 2048 px and saved as JPEG it is
 * well under 1 MB, which still reads fine for a parcel. The file is kept as is if the browser
 * cannot decode it, or if it is already small and re-saving would not make it smaller.
 */
export async function preparePhoto(file: File): Promise<File> {
  try {
    // The bitmap is turned upright from the EXIF data, so the photo is not saved sideways.
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", QUALITY),
    );
    if (!blob || blob.size === 0 || (scale === 1 && blob.size >= file.size)) return file;
    return new File([blob], `photo-${Date.now()}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}
