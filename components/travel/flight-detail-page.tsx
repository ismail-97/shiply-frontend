"use client";

import Link from "next/link";
import { FlightDetail } from "./flight-detail";
import type { TravelDict } from "./types";

export function FlightDetailPage(props: { dict: TravelDict; lang: string; id: string }) {
  return (
    <div className="flex flex-col gap-4">
      <Link href={`/${props.lang}/flights`} className="text-sm text-muted hover:underline">
        {props.dict.flights.back}
      </Link>
      <FlightDetail {...props} />
    </div>
  );
}
