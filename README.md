# Meeting room booking

[![Tests & badges](https://github.com/urchifox/meeting-room-booking/actions/workflows/badges.yml/badge.svg?branch=main)](https://github.com/urchifox/meeting-room-booking/actions/workflows/badges.yml)
![Tests](https://img.shields.io/endpoint?url=https://gist.githubusercontent.com/urchifox/7b033f417d21a33484ba6e7d1eb35a4b/raw/tests.json)
![Coverage lines](https://img.shields.io/endpoint?url=https://gist.githubusercontent.com/urchifox/7b033f417d21a33484ba6e7d1eb35a4b/raw/lines.json)
![Coverage branches](https://img.shields.io/endpoint?url=https://gist.githubusercontent.com/urchifox/7b033f417d21a33484ba6e7d1eb35a4b/raw/branches.json)

A single-page app for booking one meeting room. You pick a day, see that day's bookings, and add, edit, or delete a slot from a modal form. There is no backend: a mocked server adapter keeps bookings in memory, and they reset when the page reloads.

## Structure

```
src/
  types/       shared models (booking, time range, validation result)
  domain/      booking rules, date helpers, validation, and booking use cases
  services/    in-memory server adapter
  store/       Redux store and the bookings feature (slice, thunks, selectors)
  ui/          React page and components (Tailwind CSS)
  test/        Vitest setup, mocks, and test helpers
```

Data flows in one direction. The page dispatches a thunk, the thunk calls a domain use case, the use case validates and then calls the server adapter, and the slice stores the result. Components read state only through selectors.

## Tools

- **React 19** and **TypeScript** for the UI
- **Vite** for the dev server and production build
- **Redux Toolkit** and **React Redux** for application state
- **dayjs** for dates and times
- **Tailwind CSS 4** (`@tailwindcss/vite`) for styles. The theme lives in `src/index.css`. **clsx** joins class names, and **prettier-plugin-tailwindcss** sorts them inside `clsx` and `tw`. **PostCSS** with Autoprefixer prefixes the built CSS
- **Vitest**, **Testing Library**, and **happy-dom** for tests
- **ESLint** (typescript-eslint, React Hooks) and **Prettier** for format and lint
- **GitHub Actions** runs format, lint, typecheck, tests, and a production build on pull requests, and deploys `main` to GitHub Pages

## Architectural patterns

**Layered architecture.** `domain` owns the rules and does not import React or Redux. `services` is the only place that stores bookings. `store` orchestrates loading and mutations. `ui` renders state and dispatches actions.

**Adapter.** `serverAdapter` stands in for an HTTP API. It returns status-style results (`200`, `404`, `409`) and copies bookings on the way in and out, so callers cannot mutate the stored records. Domain use cases (`tryAddBooking`, `tryUpdateBooking`, `tryDeleteBooking`) translate those results into a `ValidationResult`.

**Redux Toolkit feature slice.** `bookingsSlice` holds the active date, bookings keyed by day, and a mutation-pending flag. Selectors live on the slice. Async work uses `createAsyncThunk`:

- Loads for the same day share one in-flight promise, so a second request does not hit the adapter again.
- Add, update, and delete are blocked with a thunk `condition` while another mutation is pending.
- `extraReducers` matchers set and clear `isMutationPending` from those thunks.

**Typed hooks.** `useAppDispatch` and `useAppSelector` are bound to `AppDispatch` and `RootState`, so components do not repeat store types.

**UI composition.** `PageBooking` is the container: it selects state, loads the active day, and opens modals. `BookingsList`, `BookingItem`, `Button`, and `Modal` are presentational. Form state lives in `useBookingForm`; modal open state and payload live in `useModalWithContent`.

**Validation as pure functions.** Rules (working hours 09:00–18:00, duration 30 minutes to 2 hours, no past slots, no overlap) sit in `domain/validation.ts` and return a discriminated union: `{ valid: true }` or `{ valid: false, errors }`. Dates and times are template-literal types (`YYYY-MM-DD`, `HH:mm`), checked at runtime with dayjs before they are treated as those types.

## Features

- See bookings for today or a selected future day
- Add a new booking, or edit and delete an existing one, from a modal form
- Optional booking title
- Validation before a booking is saved:
  - the date and start time are not in the past
  - the slot is inside working hours, 09:00–18:00
  - the duration is between 30 minutes and 2 hours
  - the slot does not overlap another booking that day
- Loading and error states for a day, with a retry action

## How to run

Install dependencies, then start the dev server:

```bash
npm install
npm run dev
```

Or open the deployed app on GitHub Pages: https://urchifox.github.io/meeting-room-booking/

Run the tests with:

```bash
npm test
```

`npm run ready` formats the code, typechecks, and runs the test suite once. `npm run format-check` is what CI uses to verify formatting and lint without writing files.
