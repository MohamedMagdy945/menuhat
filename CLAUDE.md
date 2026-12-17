# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Read first

- `AGENTS.md` — binding rules (UI zero-tolerance rules, OnPush/signals, models, images, session, workflow). Follow it exactly.
- `PROJECT_CONTEXT.md` — architecture map (routes, services, shared components, backend integration, known gaps).

Keep both up to date when you change structure or conventions.

## Commands

```bash
npm start                               # ng serve → http://localhost:4200 (development env)
npm run start:local                     # ng serve -c local → http://localhost:4200 (LAN 192.168.1.150:500)
npm run build                           # production build — must pass
npx tsc -p tsconfig.app.json --noEmit   # fast type-check (templates are only checked by the build)
npx prettier --write <files>
```

There is **no test runner** (no `test` target, no specs, Vitest not installed). Verify changes with `npm run build`; the only accepted warning is the existing initial-bundle budget warning. `README.md` is the untouched Angular CLI scaffold: its `ng test` (Vitest) and `ng e2e` sections are wrong, and `npm test` fails.

## Architecture in one paragraph

Arabic (RTL) food-ordering app, Angular 22 standalone + Tailwind v4, no SSR. `src/app/app.routes.ts` lazy-loads every page under one of five layouts, one per audience: auth (`AuthLayoutComponent`), customer (`MainLayoutComponent`), restaurant owner (`/dashboard`), platform admin (`/admin`) and delivery company/driver (`/delivery-company`), each gated by guards in `core/guards/`. The session (user data + `usertoken`) lives in `localStorage` behind `UserDataService`, which decides each role's home URL. HTTP goes through `authInterceptor` and `loadingInterceptor`, which drive the global `<app-loading>` overlay; `<app-toast-container>` sits in `App`. See `PROJECT_CONTEXT.md` §5 and §8 for each route's endpoints and response shapes.

## Things that bite

- The app is **zoneless** and every component is `OnPush`: rendered state that changes asynchronously must be a signal.
- Models: one interface/type per `*.model.ts` in the nearest `models/` folder, no `index.ts` barrels.
- Images come from `environment.filesUrl` / `FILES_ORIGIN` (`core/constants/files.constants.ts`), never `apiUrl`.
- No `hover:*` / `group-hover:*` / `active:*` classes or `:hover` CSS, and no scale/translate "floating" effects (also in `.agents/rules/ui-rules.md`).
- User-facing text is Arabic and the layout is RTL.
- TypeScript `strict` is **off**, but `noImplicitReturns`, `noImplicitOverride` and `noPropertyAccessFromIndexSignature` are on.
- Environment config lives in `src/app/core/environments/environment.ts` (production), `environment.development.ts` (`development`), and `environment.local.ts` (`local` LAN `192.168.1.150:500`), wired via `angular.json` `fileReplacements` and typed by `core/models/environment.model.ts`.
