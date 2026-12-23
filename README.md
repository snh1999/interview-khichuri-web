# interview-khichuri-web

Frontend for **Interview Khichuri**, an interview prep and job tracking workspace you can host yourself. You bring your own AI key.

React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · shadcn/ui on Base UI · react-router 8

The beta is live at https://khichuri.notoldbutbald.com. The backend is a separate repo: [interview-khichuri-api](https://github.com/snh1999/interview-khichuri-api).

## Features

- **Jobs:** pipeline tracking with status, deadlines, topics, filters, sorting, and AI extraction from a pasted job description.
- **Resumes:** an editor with live preview, three templates, public share links, per-job ATS scoring, standalone AI review with a word-level accept/reject diff, and PDF export.
- **Job profile:** the profile graph (experience, education, projects, skills and so on) that feeds resumes and job matching.
- **Prep sessions:** sessions, topics, question sets, and a client-side question bank.
- **Live mock interview:** camera preview, a talking avatar, read-aloud questions, per-question timers and streaming AI follow-ups. Drafts survive a reload.
- **Notes:** markdown notes with one attachment and a streaming "learn more" explanation.
- **Calendar:** a month/week/day grid I built by hand, merging job deadlines and interviews with custom events.
- **Prompt library:** personal prompts with likes and defaults.
- **AI keys:** bring your own key for the providers the API supports.
- **Admin:** user management, impersonation and lookup data.
- **Theming:** 23 presets, a customizer, import/export, and no flash on load.

## Stack

| Concern           | Choice                                                    |
|-------------------|-----------------------------------------------------------|
| Framework         | React 19                                                  |
| Build             | Vite 8                                                    |
| Language          | TypeScript, `strict`                                      |
| Routing           | react-router 8, declarative mode (`<BrowserRouter>`)      |
| Server state      | TanStack Query 5 (`useSuspenseQuery` first)               |
| Client state      | Zustand 5 with `persist`                                  |
| Forms             | react-hook-form + Zod 4                                   |
| UI                | shadcn/ui on **Base UI**, no Radix                        |
| Styling           | Tailwind CSS 4, CSS-first config                          |
| Icons             | Phosphor                                                  |
| Auth              | better-auth client + passkey plugin                       |
| PDF               | `@react-pdf/renderer`                                     |
| Local data        | `idb`, `minisearch`, `date-fns`                           |
| Lint / format     | Biome 2 via `ultracite`                                   |

## Getting started

```bash
npm install
```

Create `.env` in the project root:

```dotenv
VITE_API_URL=http://localhost:3000
```

That is the only variable the app reads. It is validated at load, so the app throws on boot if it is missing or malformed.

```bash
npm run dev   # http://localhost:5173
```

Start the API first, since this app has no data of its own.

There is no dev proxy. The browser calls `${VITE_API_URL}/api/v1/...` directly with credentials, so the API's CORS has to allow your exact origin. Production cookies are `SameSite=None; Secure`, so cross-site auth needs HTTPS anywhere except `localhost`.

Other scripts: `build`, `preview`, `typecheck`, `check` (Biome, no writes), `fix` (Biome, autofix), `test`, `test:watch`, `test:coverage`.

## Layout

`src/` is organized by technical layer, not by feature.

```
src/
  api/          TanStack Query hooks + types, one folder per domain
  components/   feature components by product area, plus ui/ (shadcn) and common/
  hooks/        shared hooks
  lib/          api client, IndexedDB, search, theme, auth client
  pages/        one component per route
  store/        Zustand stores
  App.tsx       the route table
  main.tsx      providers
```

Path alias: `@` is `./src`.

A few habits:

- A form is `FooForm.tsx` plus `FooForm.helpers.ts`. Same pattern for components, stores and API modules.
- New data fetching starts with `useSuspenseQuery`, with `<Spinner />` and `AppErrorSuspense` for loading and errors.
- `import type` is mandatory (`verbatimModuleSyntax`), and there are no enums (`erasableSyntaxOnly`).
- Route paths live in `src/app.constants.ts`. Use the constant, never a string literal.

## Routing

Declarative mode, with one `<Routes>` tree in `App.tsx`. Auth gating uses wrapper elements instead of loaders: a protected route redirects to login when there is no session, and guest-only routes redirect the other way.

The resume editor and admin page opt out of the sidebar layout. A few heavy routes are lazy loaded, and settings tabs live in the URL (`?tab=`) instead of local state.

## Data layer

`src/lib/api-client.ts` is the only place `fetch` is called.

- It prefixes `/api/v1`, sends credentials, times out after 60 s, and unwraps the API's `{ statusCode, message, data }` envelope.
- Failed requests throw an `ApiError`. A 401 sends you to `/login`.
- `streamPost` reads the SSE endpoints (live interview follow-ups and notes "learn more") as an async generator.

The query client is exported as `apiClient` from `src/api/index.ts`. A few rules:

- Query and mutation errors become toasts automatically.
- Invalidation is declarative. Set `meta.invalidates` (or `meta.removes`) on a mutation instead of calling `invalidateQueries` in components.
- Cache keys are all registered in one `queryKeys` object in that file. Add new ones there.

## Local state

Persisted Zustand stores (theme, filters, resume sections, calendar UI and a few others) live in `src/store/`. Most use `skipHydration`, because hydration is driven by `useLocalDataOnLogin`.

**Read this before adding persisted state.** Two accounts on one browser should not leak filters, drafts or theme choices into each other. On login, `src/hooks/useLocalDataOnLogin.ts` clears the query cache, archives the outgoing user's localStorage keys into IndexedDB, restores the incoming user's archive, and rehydrates the stores. The whole tree is blocked while that runs.

So any new persisted store that holds user data has to be added to the archive list in that hook. If it isn't, it survives a logout.

IndexedDB entries (interview drafts, ATS scores, reviews) are not swapped on account change. I accepted that gap, since two people sharing one browser is unlikely and reading them would take manual access to browser data.

## IndexedDB

Two databases through `idb`:

- `interview-khichuri-db`: ATS score and review caches, live-interview drafts and archives.
- `khichuri-localstorage-archive`: the per-user archive above.

ATS and review results are written to IndexedDB and then seeded into the query cache, so a revisit renders without a network call. If IndexedDB is unavailable, the server response is still returned.

## Theming

Tailwind 4, CSS-first, so there is no `tailwind.config.js`. Dark mode is a custom variant (`.dark`), colors are `oklch()` tokens, and one `--radius` token drives the whole radius scale.

The theme override style is injected synchronously on import, which is why there is no flash of the wrong theme.

## Auth

One better-auth client points at `VITE_API_URL`, with the admin, passkey, two-factor and last-login-method plugins. Sign-in is a passkey, email and password (with a strength meter), or Google, GitHub and GitLab.

The QR code you see is for TOTP 2FA setup, not for passkeys.

## AI features

- **Keys:** the keys screen lives in `src/components/keys/`. Keys are sent to the API and never come back.
- **ATS score and standalone review:** cached in IndexedDB.
- **Resume suggestions:** a word-level accept/reject diff.
- **Live follow-ups and notes "learn more":** streamed through `streamPost`.
- **Speech:** the browser's `speechSynthesis` or Google TTS through the API, selectable per interview. The avatar maps audio to 7 mouth shapes.
- **PDF:** the same resume template components render in the browser or through `@react-pdf/renderer`, and fonts are inlined so PDFs work offline.

## UI components

```bash
npx shadcn@latest add <component>
```

This project uses Base UI, not Radix (`components.json`, style `base-mira`), so new primitives import from `@base-ui/react`. `src/components/ui/` is excluded from Biome, so treat it as generated code.

## Lint and format

Biome handles both through the `ultracite` preset. Use `npm run check` to verify and `npm run fix` to autofix. Prettier is only there for editors, and no script calls it.

## Testing

Vitest, Testing Library, `msw` for network and `jsdom`.

```bash
npm run test
npm run test:watch
npm run test:coverage
npx vitest run <path>
```

`test:coverage` enforces 85% lines, statements and functions, and 80% branches.

The rules I follow:

- Query by what the user sees (`getByRole`, `getByLabel`, `getByText`). No class selectors, no snapshots.
- Render through the helper in `src/test/render.tsx`.
- Mock the network with MSW. Unhandled requests are errors.
- Don't mock our own hooks or components.
- No real AI calls in tests, ever.

Before pushing: `npm run typecheck && npm run check && npm run test:coverage && npm run build`.

`.rhf-test/` is a scratch folder for reproducing a `react-hook-form` dirty-tracking bug. It's not part of the build.
