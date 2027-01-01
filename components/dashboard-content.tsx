"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Block } from "@/components/dashboard/block";
import { FlightPanel } from "@/components/dashboard/flight-panel";
import { PaymentTiles } from "@/components/dashboard/payment-tiles";
import { StageTiles } from "@/components/dashboard/stage-tiles";
import { StockTile } from "@/components/dashboard/stock-tile";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiResource } from "@/hooks/use-api-resource";
import { useSession } from "@/lib/auth/session";
import { directionsOf } from "@/lib/dashboard/directions";
import { flightTiming, wallClock } from "@/lib/dashboard/timing";
import type { DashboardData, DashboardDict } from "@/lib/dashboard/types";
import { format } from "@/lib/i18n/format";
import { NO_FILTERS, withFilters } from "@/lib/shipments/filters";
import { STATUSES } from "@/lib/shipments/status";
import { useRealtime } from "@/lib/realtime";
import { cn } from "@/lib/utils";

const TICK_MS = 30_000;

/** The same shipments the tiles count: nothing is asked for a draft until part of it is paid. */
const TO_COLLECT = {
  unpaid: withFilters("", {
    ...NO_FILTERS,
    status: STATUSES.filter((s) => s !== "drafted"),
    paymentStatus: ["unpaid"],
  }),
  partial: withFilters("", { ...NO_FILTERS, paymentStatus: ["partial"] }),
};

export function DashboardContent({ dict, lang }: { dict: DashboardDict; lang: string }) {
  const state = useSession();
  const router = useRouter();
  const customer = state.status === "authenticated" && state.session.role === "customer";

  // The portal starts at the customer's shipments; the dashboard is for staff.
  useEffect(() => {
    if (customer) router.replace(`/${lang}/shipments`);
  }, [customer, lang, router]);

  if (state.status !== "authenticated" || customer) return null; // AuthGuard already handled loading / anonymous
  return <Dashboard dict={dict} lang={lang} name={state.session.user.fullName} />;
}

function Dashboard({ dict, lang, name }: { dict: DashboardDict; lang: string; name: string }) {
  const t = dict.dashboard;
  const [now, setNow] = useState(() => new Date());
  const [version, setVersion] = useState(0);

  // Countdowns move, and the day changes if the page stays open overnight.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  // Shipment changes by others move the counts without a refresh; a burst reloads once.
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reloadSoon = () => {
    clearTimeout(pending.current);
    pending.current = setTimeout(() => setVersion((v) => v + 1), 500);
  };
  useRealtime("shipment:changed", reloadSoon);
  useRealtime("shipments:changed", reloadSoon);
  useRealtime("connect", reloadSoon);

  const today = wallClock(now).slice(0, 10);
  const { data, error } = useApiResource<DashboardData>(
    `/dashboard?today=${today}`,
    dict.errors,
    version,
  );

  const orders = data?.orders;
  const directions = data ? directionsOf([...data.soon, ...data.recent]) : [];

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 py-4">
      <h1 className="text-2xl font-semibold tracking-tight">{format(t.welcome, { name })}</h1>

      {error ? (
        <Alert>{error}</Alert>
      ) : !data ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* Several directions need the whole width for their columns. */}
          <div className={cn("grid items-start gap-6", directions.length < 2 && "lg:grid-cols-2")}>
            <FlightPanel
              title={t.upcomingTitle}
              aside={<TodayCount data={data} now={now} label={t.todayCount} />}
              flights={data.soon}
              directions={directions}
              empty={t.upcomingEmpty}
              now={now}
              lang={lang}
              dict={t}
            />
            <FlightPanel
              title={t.recentTitle}
              flights={data.recent}
              directions={directions}
              empty={t.recentEmpty}
              now={now}
              lang={lang}
              dict={t}
            />
          </div>

          <Block title={t.stagesTitle}>
            <StageTiles counts={data.byStatus} lang={lang} dict={dict} />
          </Block>

          <Block title={t.paymentsTitle}>
            <PaymentTiles
              toCollect={data}
              hrefOf={(status) => `/${lang}/shipments?${TO_COLLECT[status]}`}
              lang={lang}
              dict={dict}
            />
          </Block>

          {orders && orders.payments.unpaid + orders.payments.partial > 0 && (
            <Block title={t.ordersTitle}>
              <PaymentTiles
                toCollect={orders}
                hrefOf={(status) => `/${lang}/orders?status=${status}`}
                lang={lang}
                dict={dict}
              />
            </Block>
          )}

          {data.stock && (
            <Block title={t.stockTitle}>
              <StockTile stock={data.stock} lang={lang} dict={t} />
            </Block>
          )}
        </>
      )}
    </section>
  );
}

/** A red chip when something leaves today, so it is the first thing the eye finds. */
function TodayCount({ data, now, label }: { data: DashboardData; now: Date; label: string }) {
  const n = data.soon.filter((f) => {
    const timing = flightTiming(f.departsAt, now);
    return timing.kind === "today";
  }).length;
  if (n === 0) return null;
  return (
    <span className="rounded-full bg-danger px-2.5 py-0.5 text-xs font-semibold text-white">
      {format(label, { n })}
    </span>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy>
      <div className="grid gap-6 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            {[0, 1, 2].map((j) => (
              <Skeleton key={j} className="h-16 rounded-xl" />
            ))}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-40 rounded-2xl" />
    </div>
  );
}
