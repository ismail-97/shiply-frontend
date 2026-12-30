This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Browser tests

`pnpm test:e2e` runs Playwright against the whole app. It needs the backend repository next to this
one (or `BACKEND_DIR`), with its `.env` and its services up (`pnpm db:up` there). It uses a
database of its own (`POSTGRES_TEST_DB` plus `_browser`), created on the first run and emptied on every
run, so it can run at the same time as the backend's e2e tests. It starts its own servers on ports
3100 and 3101 and builds both apps first. Once, before the first run:
`pnpm exec playwright install chromium`. Screenshots are written to `test-results/`.

These tests are not part of CI yet: the job would need access to the backend repository.

## Production

Deployed on Vercel; the backend, its database and Redis run on Railway. The environment variables
and the steps are in `docs/DEPLOYMENT.md` in the backend repository.
