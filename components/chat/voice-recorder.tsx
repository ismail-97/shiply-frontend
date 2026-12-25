"use client";

import { Mic, Square, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export interface VoiceWords {
  record: string;
  stopRecording: string;
  cancelRecording: string;
  recording: string;
  micFailed: string;
}

/** Ten minutes at this rate is about 2.4 MB, inside the chat's 5 MB limit. */
const MAX_SECONDS = 600;
const BITS_PER_SECOND = 32_000;

/** Chrome records webm, Safari mp4, Firefox ogg: the first one this browser can make. */
const FORMATS = [
  { mime: "audio/webm;codecs=opus", extension: "weba" },
  { mime: "audio/webm", extension: "weba" },
  { mime: "audio/mp4", extension: "m4a" },
  { mime: "audio/ogg;codecs=opus", extension: "ogg" },
];

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** A microphone button; while recording it becomes a bar with the time, stop and discard. */
export function VoiceRecorder({
  words,
  disabled,
  onRecorded,
  onActive,
  onError,
}: {
  words: VoiceWords;
  disabled?: boolean;
  onRecorded: (voice: File) => void;
  onActive: (active: boolean) => void;
  onError: (message: string | null) => void;
}) {
  const [seconds, setSeconds] = useState<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const keep = useRef(true);
  const latest = useRef({ onRecorded, onActive });
  useEffect(() => {
    latest.current = { onRecorded, onActive };
  });
  // Leaving the chat while recording throws the recording away and frees the microphone.
  useEffect(
    () => () => {
      keep.current = false;
      if (recorder.current?.state === "recording") recorder.current.stop();
    },
    [],
  );

  // The clock is the time since the start, so a busy page cannot make it run slow.
  useEffect(() => {
    if (seconds === null) return;
    const began = Date.now() - seconds * 1000;
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - began) / 1000);
      if (elapsed >= MAX_SECONDS) recorder.current?.stop();
      setSeconds(Math.min(elapsed, MAX_SECONDS));
    }, 250);
    return () => window.clearInterval(timer);
    // Only the start matters; later ticks change `seconds` themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds === null]);

  const supported =
    typeof MediaRecorder !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function";

  async function start() {
    const format = FORMATS.find((f) => MediaRecorder.isTypeSupported(f.mime));
    if (!format) return onError(words.micFailed);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return onError(words.micFailed);
    }
    onError(null);
    const parts: Blob[] = [];
    const rec = new MediaRecorder(stream, {
      mimeType: format.mime,
      audioBitsPerSecond: BITS_PER_SECOND,
    });
    rec.ondataavailable = (e) => e.data.size > 0 && parts.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      recorder.current = null;
      setSeconds(null);
      latest.current.onActive(false);
      if (keep.current && parts.length)
        latest.current.onRecorded(
          new File(parts, `voice-${Date.now()}.${format.extension}`, { type: format.mime }),
        );
    };
    keep.current = true;
    recorder.current = rec;
    rec.start();
    setSeconds(0);
    onActive(true);
  }

  const finish = (save: boolean) => {
    keep.current = save;
    recorder.current?.stop();
  };

  if (!supported) return null;

  if (seconds !== null)
    return (
      <div
        role="group"
        aria-label={words.recording}
        className="flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-lg border border-danger/40 bg-pay-unpaid-bg px-3"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={words.cancelRecording}
          title={words.cancelRecording}
          className="size-8 shrink-0 rounded-full border-0 text-muted hover:text-danger"
          onClick={() => finish(false)}
        >
          <Trash2 aria-hidden className="size-4" />
        </Button>
        <span aria-hidden className="size-2.5 shrink-0 animate-pulse rounded-full bg-danger" />
        <span role="timer" className="flex-1 text-sm font-medium tabular-nums" dir="ltr">
          {words.recording} {clock(seconds)}
        </span>
        <Button
          type="button"
          size="icon"
          aria-label={words.stopRecording}
          title={words.stopRecording}
          className="size-8 shrink-0 rounded-full"
          onClick={() => finish(true)}
        >
          <Square aria-hidden className="size-3.5 fill-current" />
        </Button>
      </div>
    );

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={disabled}
      aria-label={words.record}
      title={words.record}
      className="size-10 shrink-0 rounded-full border-0 text-muted hover:bg-accent-soft hover:text-accent-text"
      onClick={() => void start()}
    >
      <Mic aria-hidden className="size-5" />
    </Button>
  );
}
