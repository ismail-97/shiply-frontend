"use client";

import { useState } from "react";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";

/** A person's picture in a circle, or their initials when there is none or it cannot load. */
export function Avatar({
  name,
  url,
  title,
  className,
}: {
  name: string;
  url: string | null | undefined;
  title?: string;
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  return (
    <span
      title={title}
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-accent-soft font-semibold text-accent-text",
        className,
      )}
    >
      {url && url !== broken ? (
        // The link is signed and short-lived, so it cannot go through the image optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          draggable={false}
          onError={() => setBroken(url)}
          className="size-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
