"use client";

import Link from "next/link";
import type { ShipmentsDict } from "@/lib/shipments/types";
import { PortalShipmentDetail } from "./portal-shipment-detail";

export function PortalShipmentPage(props: { dict: ShipmentsDict; lang: string; id: string }) {
  return (
    <div className="flex flex-col gap-4">
      <Link href={`/${props.lang}/shipments`} className="text-sm text-muted hover:underline">
        {props.dict.shipments.back}
      </Link>
      <PortalShipmentDetail {...props} />
    </div>
  );
}
