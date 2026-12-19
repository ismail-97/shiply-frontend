"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { ShipmentForm } from "./shipment-form";

export function ShipmentDialog({
  dict,
  lang,
  editing,
  onClose,
  onSaved,
}: {
  dict: ShipmentsDict;
  lang: string;
  editing: Shipment | "new" | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  return (
    <Dialog open={editing !== null} onOpenChange={(o) => !o && onClose()}>
      {editing !== null && (
        <DialogContent
          title={editing === "new" ? dict.shipments.new : dict.shipments.editTitle}
          className="max-h-[90vh] max-w-3xl overflow-y-auto"
        >
          <ShipmentForm
            key={editing === "new" ? "new" : editing.id}
            dict={dict}
            lang={lang}
            shipment={editing === "new" ? null : editing}
            onDone={onSaved}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}
