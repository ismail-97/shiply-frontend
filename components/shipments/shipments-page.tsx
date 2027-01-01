"use client";

import { Columns3, Import, ListChecks, Plus, Rows3, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { canImport } from "@/components/travel/types";
import { GoodsImport } from "@/components/import/goods-import";
import type { GoodsDict } from "@/components/import/types";
import { Button } from "@/components/ui/button";
import { SharePictures } from "@/components/files/share-pictures";
import { loadShipmentPictures } from "@/components/files/shipment-pictures";
import { useApiResource } from "@/hooks/use-api-resource";
import { useSelection } from "@/hooks/use-selection";
import { useShipmentFilters } from "@/hooks/use-shipment-filters";
import { useSession } from "@/lib/auth/session";
import { format } from "@/lib/i18n/format";
import type { Paginated } from "@/lib/pagination";
import { shipmentTitle } from "@/lib/shipments/format";
import type { Shipment } from "@/lib/shipments/types";
import { cn } from "@/lib/utils";
import { Drawer } from "@/components/ui/drawer";
import { useRealtime } from "@/lib/realtime";
import { BulkEditDialog } from "./bulk-edit-dialog";
import { FilterChips } from "./filter-chips";
import { ShipmentFiltersDrawer } from "./filters-drawer";
import { SelectionBar } from "./selection-bar";
import { ShipmentDetail } from "./shipment-detail";
import { NewShipmentDialog } from "./shipment-dialog";
import { ShipmentsBoard } from "./shipments-board";
import { ShipmentsTable } from "./shipments-table";

const VIEWS = [
  { id: "board", Icon: Columns3 },
  { id: "table", Icon: Rows3 },
] as const;

export function ShipmentsPage({ dict, lang }: { dict: GoodsDict; lang: string }) {
  const t = dict.shipments;
  const session = useSession();
  const imports = session.status === "authenticated" && canImport(session.session.role);
  const [view, setView] = useState<"board" | "table">("board");
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [version, setVersion] = useState(0);
  const [opened, setOpened] = useState<Shipment | null>(null);
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const filters = useShipmentFilters(lang);
  const reload = () => setVersion((v) => v + 1);

  const [selecting, setSelecting] = useState(false);
  const [editing, setEditing] = useState(false);
  const selection = useSelection(JSON.stringify([view, search, filters.params]));
  const stopSelecting = () => {
    setSelecting(false);
    selection.clear();
  };

  // All that the search and filters leave, whichever view is open.
  const counted = new URLSearchParams({ ...filters.params, limit: "1" });
  if (search) counted.set("q", search);
  const { data: count } = useApiResource<Paginated<Shipment>>(
    `/shipments?${counted}`,
    dict.errors,
    version,
  );

  useEffect(() => {
    const timer = setTimeout(() => setSearch(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  // Changes made by others move cards without a refresh; a burst of them reloads once.
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reloadSoon = () => {
    clearTimeout(pending.current);
    pending.current = setTimeout(reload, 500);
  };
  useRealtime("shipment:changed", reloadSoon);
  useRealtime("shipments:changed", reloadSoon);
  useRealtime("connect", reloadSoon);

  return (
    // The chips' line and its gap, which the board gives up when they show.
    <div className={cn("flex flex-col gap-3", filters.count > 0 && "[--chips-height:44px]")}>
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          {count && (
            <span
              title={format(t.totalCount, { count: count.meta.total })}
              className="rounded-full bg-accent-soft px-2.5 py-0.5 text-sm font-semibold text-accent-text tabular-nums"
            >
              <span aria-hidden>{count.meta.total}</span>
              <span className="sr-only">{format(t.totalCount, { count: count.meta.total })}</span>
            </span>
          )}
        </div>
        {/* On a phone: title and actions, then this line, then the view switcher. */}
        <div className="flex w-full items-center gap-2 max-sm:order-1 sm:w-auto sm:max-w-md sm:grow sm:basis-80 sm:gap-3">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{dict.table.search}</span>
            <Search
              aria-hidden
              className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={dict.table.search}
              className="h-10 w-full rounded-lg border border-line bg-background ps-9 pe-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
            />
          </label>
          <ShipmentFiltersDrawer dict={dict} lang={lang} state={filters} />
          <Button
            variant="outline"
            aria-label={t.select}
            title={t.select}
            aria-pressed={selecting}
            className={cn("size-10 shrink-0 p-0", selecting && "bg-accent-soft text-accent-text")}
            onClick={() => (selecting ? stopSelecting() : setSelecting(true))}
          >
            <ListChecks aria-hidden className="size-[18px]" />
          </Button>
          {(filters.count > 0 || search) && (
            <SharePictures
              dict={dict}
              className="size-10"
              load={(signal) =>
                loadShipmentPictures(
                  { ...filters.params, ...(search && { q: search }) },
                  signal,
                  lang,
                )
              }
            />
          )}
        </div>
        <div
          role="group"
          aria-label={t.view}
          className="flex gap-0.5 max-sm:order-2 sm:ms-auto rounded-xl border border-line bg-background p-1"
        >
          {VIEWS.map(({ id, Icon }) => (
            <button
              key={id}
              type="button"
              aria-label={t[id]}
              title={t[id]}
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={cn(
                "grid h-8 w-10 place-items-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-accent",
                view === id
                  ? "bg-accent-soft text-accent-text"
                  : "text-muted hover:bg-surface hover:text-foreground",
              )}
            >
              <Icon aria-hidden className="size-[18px]" strokeWidth={1.75} />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 max-sm:ms-auto">
          {imports && (
            <Button
              variant="outline"
              title={dict.importer.button}
              className="relative max-sm:size-10 max-sm:p-0"
              onClick={() => setImporting(true)}
            >
              <Import aria-hidden className="size-5 sm:hidden" />
              <span className="max-sm:sr-only">{dict.importer.button}</span>
            </Button>
          )}
          <Button
            title={t.new}
            className="relative max-sm:size-10 max-sm:p-0"
            onClick={() => setCreating(true)}
          >
            <Plus aria-hidden className="size-5 sm:hidden" />
            <span className="max-sm:sr-only">{t.new}</span>
          </Button>
        </div>
      </header>
      <FilterChips dict={dict} lang={lang} state={filters} />

      {view === "board" ? (
        <ShipmentsBoard
          key={JSON.stringify([search, filters.params])}
          dict={dict}
          lang={lang}
          search={search}
          filters={filters}
          version={version}
          selection={selecting ? selection : undefined}
          onChanged={reload}
          onOpen={setOpened}
        />
      ) : (
        <ShipmentsTable
          dict={dict}
          lang={lang}
          search={search}
          filters={filters}
          version={version}
          selection={selecting ? selection : undefined}
        />
      )}

      {selecting && (
        <SelectionBar
          dict={dict}
          count={selection.ids.size}
          onEdit={() => setEditing(true)}
          onCancel={stopSelecting}
        />
      )}
      {editing && (
        <BulkEditDialog
          dict={dict}
          ids={[...selection.ids]}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            stopSelecting();
            reload();
          }}
        />
      )}

      <Drawer
        open={opened !== null}
        onClose={() => setOpened(null)}
        title={opened ? shipmentTitle(opened, lang) : ""}
        closeLabel={dict.table.close}
      >
        {opened && (
          <ShipmentDetail
            key={opened.id}
            dict={dict}
            lang={lang}
            id={opened.id}
            onChanged={reload}
            onArchived={() => setOpened(null)}
          />
        )}
      </Drawer>

      {importing && (
        <GoodsImport
          dict={dict}
          lang={lang}
          onClose={() => setImporting(false)}
          onImported={reload}
        />
      )}

      <NewShipmentDialog
        dict={dict}
        lang={lang}
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={reload}
        onSaved={() => {
          setCreating(false);
          reload();
        }}
      />
    </div>
  );
}
