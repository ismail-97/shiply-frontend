/** Phones refuse to draw a canvas of more than about 16 million points. */
const LONGEST_SIDE = 4096;
const QUALITY = 0.92;
const AVATAR_SIDE = 256;

/** A part of a picture, in fractions of its width and height from the top left. */
export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PictureEdit {
  /** Clockwise, a multiple of 90. */
  degrees: number;
  /** What to keep, seen before turning; null keeps everything. */
  crop: Area | null;
}

async function save(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
  if (!blob?.size) throw new Error("The picture could not be saved");
  return blob;
}

/** An edited copy of the picture, in its own type if the browser can write it. */
export async function editPicture(picture: Blob, { degrees, crop }: PictureEdit): Promise<Blob> {
  const bitmap = await createImageBitmap(picture, { imageOrientation: "from-image" });
  const from = {
    x: Math.round((crop?.x ?? 0) * bitmap.width),
    y: Math.round((crop?.y ?? 0) * bitmap.height),
    width: Math.max(1, Math.round((crop?.width ?? 1) * bitmap.width)),
    height: Math.max(1, Math.round((crop?.height ?? 1) * bitmap.height)),
  };
  const scale = Math.min(1, LONGEST_SIDE / Math.max(from.width, from.height));
  const width = Math.max(1, Math.round(from.width * scale));
  const height = Math.max(1, Math.round(from.height * scale));
  const sideways = degrees % 180 !== 0;
  const canvas = document.createElement("canvas");
  canvas.width = sideways ? height : width;
  canvas.height = sideways ? width : height;
  const context = canvas.getContext("2d")!;
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((degrees * Math.PI) / 180);
  context.drawImage(
    bitmap,
    ...([from.x, from.y, from.width, from.height] as const),
    ...([-width / 2, -height / 2, width, height] as const),
  );
  bitmap.close();
  return save(canvas, picture.type);
}

/** The middle square of a picture, small enough for a circle beside a name. */
export async function avatarOf(picture: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(picture, { imageOrientation: "from-image" });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR_SIDE;
  const context = canvas.getContext("2d")!;
  // A see-through picture would turn black as JPEG.
  context.fillStyle = "white";
  context.fillRect(0, 0, AVATAR_SIDE, AVATAR_SIDE);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    ...([(bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side] as const),
    ...([0, 0, AVATAR_SIDE, AVATAR_SIDE] as const),
  );
  bitmap.close();
  return save(canvas, "image/jpeg");
}
