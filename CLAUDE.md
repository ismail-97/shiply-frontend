@AGENTS.md

# Project rules (Shiply frontend)

Next.js 16 (breaking changes: read `node_modules/next/dist/docs/` before using an API), React 19, Tailwind 4, pnpm. Backend and domain rules: `../backend/CLAUDE.md` and `../backend/docs/DOMAIN.md`.

## Workflow
- Do not commit or push unless asked. Never commit `.env.local`.
- Before calling work done run `pnpm typecheck`, `pnpm lint`, and `pnpm build` when routes change.
- Ask before adding a dependency.

## File structure (separate folder per concern, per feature)
```
app/[lang]/(group)/<route>/page.tsx      thin: compose components only
components/<feature>/                    UI components
components/ui/                           shared primitives
hooks/<feature>/                         React hooks
lib/<feature>/  api.ts  schemas.ts  types.ts  constants.ts
lib/i18n/dictionaries/{en,ar,tr}.json
```
- No data fetching, types or schemas inline in page files. Keep one component per file, kebab-case names.
- Existing code lives in `lib/auth` and `components/auth`; follow that split for new features.

## i18n and RTL
- Every user-facing string goes in all three dictionaries (en, ar, tr); the typed keys come from `en.json`. No hardcoded text.
- Map backend error `code`s to translated messages; never display raw server messages.
- Use logical CSS (`ms-`, `me-`, `ps-`, `pe-`, `start`, `end`, `text-start`) instead of left/right. Test pages in `ar`.
- Format dates, numbers and money with `Intl` using the active locale.

## Auth and data
- The access token lives in memory only; never in localStorage, sessionStorage or non-httpOnly cookies. Call the API through `authedApi`.
- Browser requests go to `/api/*` (Next rewrite), except the WebSocket, which connects to the backend origin.
- Every list uses server-side pagination, search and sort. Never fetch everything and filter client-side.
- Validate forms with Zod schemas in `lib/<feature>/schemas.ts`, mirroring the backend.
- Hide money/profit UI for roles that may not see it; the backend is still the source of truth.

## Shared building blocks
- Shell: `components/shell`. A page appears in the sidebar only after its `available` flag in `lib/nav.ts` is set to true; role limits live there too.
- Lists: `usePaginatedQuery` (hooks) feeds `DataTable` (components/data-table). Don't write another table or fetch loop.
- Forms: `useZodForm` with the Zod schema in `lib/<feature>/schemas.ts`; field errors are `validation.*` dictionary keys.
- UI primitives live in `components/ui` (shadcn-style, built on `radix-ui`); use `cn()` from `lib/utils`. Toasts: `import { toast } from "sonner"`.
- Colours come from the tokens in `app/globals.css` (status and payment colours included). No hard-coded hex values in components.

## Code style
- Server components by default; add `"use client"` only where needed.
- Comments only for non-obvious "why", one or two lines.
- Accessible by default: labels, focus states, keyboard support, `aria-*` for dynamic content.
- No `any`; no dead code.

## Formatting

Prettier owns formatting (`printWidth` 100, see `.prettierrc`). Do not hand-wrap or fight it: staged files are formatted on commit, `pnpm format` formats everything, and CI runs `pnpm format:check`. Keep lines under 100 characters.
