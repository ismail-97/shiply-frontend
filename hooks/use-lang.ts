"use client";

import { useParams } from "next/navigation";

/** The screen's language, for shared inputs that are not handed one. */
export const useLang = () => useParams<{ lang: string }>().lang;
