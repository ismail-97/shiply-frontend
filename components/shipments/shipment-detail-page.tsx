"use client";

import Link from "next/link";
import type { ShipmentsDict } from "@/lib/shipments/types";
import { ShipmentDetail } from "./shipment-detail";

export function ShipmentDetailPage(props: { dict: ShipmentsDict; lang: string; id: string }) {
  return (
    <div className="flex flex-col gap-4">
      <Link href={`/${props.lang}/shipments`} className="text-sm text-muted hover:underline">
        {props.dict.shipments.back}
      </Link>
      <ShipmentDetail {...props} withTitle />
    </div>
  );
}
