"use client";

import { useState } from "react";

/**
 * An image shown in place. The first link is kept, so reloading the list does not download the
 * picture again; a new one is only taken if that one fails.
 */
export function ImagePreview({
  url,
  name,
  onOpen,
}: {
  url: string;
  name: string;
  onOpen: () => void;
}) {
  const [src, setSrc] = useState(url);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full overflow-hidden rounded-lg border border-line bg-surface focus-visible:outline-2 focus-visible:outline-accent"
    >
      {/* The link is signed and short-lived, so it cannot go through the image optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={name}
        onError={() => setSrc(url)}
        className="max-h-72 min-h-24 w-full object-contain"
      />
    </button>
  );
}
