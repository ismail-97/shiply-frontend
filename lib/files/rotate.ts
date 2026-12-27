/** Phones refuse to draw a canvas of more than about 16 million points. */
const LONGEST_SIDE = 4096;
const QUALITY = 0.92;

/** A copy of the picture turned clockwise by a multiple of 90 degrees, in its own type if possible. */
export async function rotatePicture(picture: Blob, degrees: number): Promise<Blob> {
  const bitmap = await createImageBitmap(picture, { imageOrientation: "from-image" });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const sideways = degrees % 180 !== 0;
  const canvas = document.createElement("canvas");
  canvas.width = sideways ? height : width;
  canvas.height = sideways ? width : height;
  const context = canvas.getContext("2d")!;
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((degrees * Math.PI) / 180);
  context.drawImage(bitmap, -width / 2, -height / 2, width, height);
  bitmap.close();
  const turned = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, picture.type, QUALITY),
  );
  if (!turned?.size) throw new Error("The picture could not be turned");
  return turned;
}
