import { Select } from "@/components/ui/select";
import type { ArchivedView, MasterDict } from "./types";

export function ArchivedFilter({
  dict,
  value,
  onChange,
}: {
  dict: MasterDict["master"];
  value: ArchivedView;
  onChange: (v: ArchivedView) => void;
}) {
  return (
    <Select
      aria-label={dict.status}
      className="h-9 w-auto"
      value={value}
      onChange={(e) => onChange(e.target.value as ArchivedView)}
    >
      <option value="active">{dict.showActive}</option>
      <option value="archived">{dict.showArchived}</option>
      <option value="all">{dict.showAll}</option>
    </Select>
  );
}
