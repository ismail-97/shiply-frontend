"use client";

import { Camera } from "lucide-react";
import { useRef, useSyncExternalStore, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { preparePhoto } from "@/lib/files/camera";

export interface CameraWords {
  takePhoto: string;
}

const COARSE = "(pointer: coarse)";
const subscribe = (notify: () => void) => {
  const query = window.matchMedia(COARSE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/** A phone opens its own camera app. A computer has nothing to offer here, so no button. */
export function CameraButton({
  words,
  onPhoto,
  children,
  ...button
}: Omit<ComponentProps<typeof Button>, "onClick" | "onChange"> & {
  words: CameraWords;
  onPhoto: (photo: File) => void;
}) {
  const phone = useRef<HTMLInputElement>(null);
  const touch = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(COARSE).matches,
    () => false,
  );
  if (!touch) return null;

  return (
    <>
      <Button
        type="button"
        aria-label={words.takePhoto}
        {...button}
        onClick={() => phone.current?.click()}
      >
        {children ?? <Camera aria-hidden className="size-5" />}
      </Button>
      <input
        ref={phone}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={async (e) => {
          const photo = e.target.files?.[0];
          e.target.value = "";
          if (photo) onPhoto(await preparePhoto(photo));
        }}
      />
    </>
  );
}
