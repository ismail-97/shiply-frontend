"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { ShipmentsDict } from "@/lib/shipments/types";
import { ShipmentForm } from "./shipment-form";

export function NewShipmentDialog({
  dict,
  lang,
  open,
  onClose,
  onSaved,
}: {
  dict: ShipmentsDict;
  lang: string;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      {open && (
        <DialogContent
          title={dict.shipments.new}
          className="max-h-[90vh] max-w-3xl overflow-y-auto"
        >
          <ShipmentForm dict={dict} lang={lang} shipment={null} onDone={onSaved} />
        </DialogContent>
      )}
    </Dialog>
  );
}
