import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";

export function FormFooter({
  dict,
  submit,
  loading,
  disabled,
}: {
  dict: Pick<Dictionary, "master">;
  submit: string;
  loading: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="flex justify-end gap-2">
      <DialogClose asChild>
        <Button type="button" variant="outline">
          {dict.master.cancel}
        </Button>
      </DialogClose>
      <Button type="submit" loading={loading} disabled={disabled}>
        {submit}
      </Button>
    </div>
  );
}
