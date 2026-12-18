# Meeting room booking

[Live demo](https://urchifox.github.io/meeting-room-booking/)

[![Tests & badges](https://github.com/urchifox/meeting-room-booking/actions/workflows/badges.yml/badge.svg?branch=main)](https://github.com/urchifox/meeting-room-booking/actions/workflows/badges.yml)
![unit tests](https://img.shields.io/endpoint?url=https://gist.githubusercontent.com/urchifox/7b033f417d21a33484ba6e7d1eb35a4b/raw/tests.json)
![Coverage lines](https://img.shields.io/endpoint?url=https://gist.githubusercontent.com/urchifox/7b033f417d21a33484ba6e7d1eb35a4b/raw/lines.json)
![Coverage branches](https://img.shields.io/endpoint?url=https://gist.githubusercontent.com/urchifox/7b033f417d21a33484ba6e7d1eb35a4b/raw/branches.json)
![e2e tests](https://img.shields.io/endpoint?url=https%3A%2F%2Fgist.githubusercontent.com%2Furchifox%2F7b033f417d21a33484ba6e7d1eb35a4b%2Fraw%2Fplaywright.json)

## Description

A single-page app for booking one meeting room.
You pick a day, see that day's bookings,
and add or edit a slot in a modal form, or delete it from a confirmation dialog.

## Highlights

- Layered architecture:
  `domain` owns booking rules without importing React or Redux;
  `services`, `store`, and `ui` stay in separate roles
- Redux Toolkit feature slice with `createAsyncThunk`:
  same-day loads share one in-flight promise;
  add/update/delete are blocked while a mutation is pending
- Pure validation as discriminated unions
  (`{ valid: true }` | `{ valid: false, errors }`),
  with `YYYY-MM-DD` / `HH:mm` template-literal types checked at runtime via dayjs
- `serverAdapter` fetches `https://mrb-api` and returns `200` / `404` / `409`;
  MSW in `src/mocks` intercepts those requests in the browser,
  keeps bookings in memory,
  and copies them so callers cannot mutate stored records
- Tests at domain, services, store, and UI levels with Vitest and Testing Library
  (`happy-dom` for component tests;
  `jsdom` and `axe-core` for the page accessibility check);
  end-to-end coverage with Playwright across desktop and mobile browsers
- CI on pull requests runs format check, lint, typecheck, unit and e2e tests,
  and a production build;
  `main` updates coverage badges and deploys to GitHub Pages

## Tech Stack

- **React 19** and **TypeScript** for the UI
- **Vite** for the dev server and production build
- **Redux Toolkit** and **React Redux** for application state
- **dayjs** for dates and times
- **MSW** for the in-browser API (`src/mocks`; worker script in `public`)
- **Tailwind CSS 4** (`@tailwindcss/vite`); theme in `src/index.css`;
  **clsx** / `tw` helpers; **prettier-plugin-tailwindcss**;
  **PostCSS** + Autoprefixer
- **Vitest**, **Testing Library**, **happy-dom**, **jsdom**,
  and **axe-core** for unit and component tests
- **Playwright** for end-to-end tests across desktop and mobile browsers
- **ESLint** (typescript-eslint, React Hooks, jsx-a11y)
  and **Prettier** for format and lint
- **GitHub Actions** runs format, lint, typecheck, tests,
  and a production build on pull requests, and deploys `main` to GitHub Pages

## Engineering Decisions

**Layered architecture.** `domain` owns the rules
and does not import React or Redux.
`services` is the only place that calls the API.
`mocks` is the only place that stores bookings.
`store` orchestrates loading and mutations.
`ui` renders state and dispatches actions.
Data flows one way: page → thunk → domain use case → server adapter → slice;
components read state only through selectors.

**Adapter.** `serverAdapter` calls `https://mrb-api` with `fetch`.
It returns status-style results (`200`, `404`, `409`).
MSW handlers in `src/mocks` stand in for that API,
keep bookings in memory, and copy them on the way in and out,
so callers cannot mutate the stored records.
Domain use cases (`tryAddBooking`, `tryUpdateBooking`, `tryDeleteBooking`)
translate those results into a `ValidationResult`.

**Redux Toolkit feature slice.** `bookingsSlice` holds the active date,
bookings keyed by day, and a mutation-pending flag.
Selectors live on the slice.
`useAppDispatch` and `useAppSelector` are bound to `AppDispatch` and `RootState`,
so components do not repeat store types.
Async work uses `createAsyncThunk`:
- Loads for the same day share one in-flight promise,
  so a second request does not hit the adapter again.
- Add, update, and delete are blocked with a thunk `condition`
  while another mutation is pending.
- `extraReducers` matchers set and clear `isMutationPending` from those thunks.

**UI composition.** `PageBooking` is the container:
it selects state, loads the active day, and opens modals.
List, item, button, and modal components are presentational.
Form state lives in `useBookingForm`;
modal open state and payload live in `useModalWithContent`.
`useListAnnouncement` holds list-change announcements for a polite live region.
Modals use the native `<dialog>` element.

**Validation as pure functions.** Rules (working hours 09:00–18:00,
duration 30 minutes to 2 hours, no past slots, no overlap)
sit in `domain/validation.ts` and `domain/rules.ts`.

## Quick Start

```bash
npm install
npm run dev
```

Or open the deployed app on GitHub Pages:
https://urchifox.github.io/meeting-room-booking/

## Project Structure

```
src/
  types/       shared models (booking, time range, validation result)
  domain/      booking rules, date helpers, validation, and booking use cases
  services/    fetch client for `https://mrb-api`
  mocks/       MSW setup, handlers, and seed bookings
  store/       Redux store and the bookings feature (slice, thunks, selectors)
  ui/          React page and components (Tailwind CSS)
  utils/       shared helpers
  test/        Vitest setup, mocks, and test helpers
```

## Known Limitations

There is no backend: MSW handlers keep bookings in memory,
and they reset when the page reloads.
