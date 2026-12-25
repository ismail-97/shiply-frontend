"use client";

import { Camera } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { preparePhoto } from "@/lib/files/camera";

export interface CameraWords {
  takePhoto: string;
  capture: string;
  cancel: string;
  cameraFailed: string;
}

/** A phone opens its own camera app; a computer gets a live view from its webcam. */
const hasTouchScreen = () => window.matchMedia("(pointer: coarse)").matches;

/** Takes one photo and hands it over, ready to upload. */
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
  const [open, setOpen] = useState(false);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || !video) return;
    let stream: MediaStream | undefined;
    let stopped = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        video.srcObject = s;
        return video.play().then(() => setReady(true));
      })
      .catch(() => !stopped && setFailed(true));
    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open, video]);

  function start() {
    if (hasTouchScreen() || !navigator.mediaDevices?.getUserMedia) {
      phone.current?.click();
      return;
    }
    setReady(false);
    setFailed(false);
    setOpen(true);
  }

  function snap() {
    if (!video || !ready) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      setOpen(false);
      onPhoto(await preparePhoto(new File([blob], "photo.jpg", { type: "image/jpeg" })));
    }, "image/jpeg");
  }

  return (
    <>
      <Button type="button" {...button} onClick={start}>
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
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={words.takePhoto} className="max-w-xl">
          {failed && <Alert>{words.cameraFailed}</Alert>}
          <video
            ref={setVideo}
            playsInline
            muted
            aria-hidden
            className="aspect-video w-full rounded-lg bg-black object-cover"
            hidden={failed}
          />
          <div className="mt-4 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline">{words.cancel}</Button>
            </DialogClose>
            <Button onClick={snap} disabled={!ready}>
              <Camera aria-hidden className="size-4" />
              {words.capture}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
