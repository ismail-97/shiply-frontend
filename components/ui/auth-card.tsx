import type { ReactNode } from "react";

/** Title block + body used by every auth screen. */
export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-black/65 dark:text-white/65">{subtitle}</p>}
      </header>
      {children}
    </div>
  );
}
