import type { ShipmentStatus } from "@/components/ui/badge";
import type { BackendStatus } from "./types";

export const STATUSES: readonly BackendStatus[] = [
  "drafted",
  "prepared",
  "on_way",
  "arrived",
  "ready_to_deliver",
  "delivered",
];

/** The badge and its dictionary use shorter keys than the API. */
export const BADGE_KEY: Record<BackendStatus, ShipmentStatus> = {
  drafted: "drafted",
  prepared: "prepared",
  on_way: "onway",
  arrived: "arrived",
  ready_to_deliver: "ready",
  delivered: "delivered",
};

export const COLUMN_TONE: Record<BackendStatus, { bar: string; surface: string }> = {
  drafted: { bar: "bg-st-drafted", surface: "bg-st-drafted-bg/35" },
  prepared: { bar: "bg-st-prepared", surface: "bg-st-prepared-bg/35" },
  on_way: { bar: "bg-st-onway", surface: "bg-st-onway-bg/35" },
  arrived: { bar: "bg-st-arrived", surface: "bg-st-arrived-bg/35" },
  ready_to_deliver: { bar: "bg-st-ready", surface: "bg-st-ready-bg/35" },
  delivered: { bar: "bg-st-delivered", surface: "bg-st-delivered-bg/35" },
};

/** A card wears its status: a stripe, and a soft fill for the parts that echo it. */
export const CARD_TONE: Record<BackendStatus, { bar: string; soft: string }> = {
  drafted: {
    bar: "bg-st-drafted",
    soft: "bg-st-drafted-bg text-st-drafted-fg",
  },
  prepared: {
    bar: "bg-st-prepared",
    soft: "bg-st-prepared-bg text-st-prepared-fg",
  },
  on_way: {
    bar: "bg-st-onway",
    soft: "bg-st-onway-bg text-st-onway-fg",
  },
  arrived: {
    bar: "bg-st-arrived",
    soft: "bg-st-arrived-bg text-st-arrived-fg",
  },
  ready_to_deliver: {
    bar: "bg-st-ready",
    soft: "bg-st-ready-bg text-st-ready-fg",
  },
  delivered: {
    bar: "bg-st-delivered",
    soft: "bg-st-delivered-bg text-st-delivered-fg",
  },
};
