import * as matchers from "@testing-library/jest-dom/matchers"
import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { expect } from "vitest"

import { mockedCurrentTime, mockedToday } from "./mocks"

vi.mock("../services/serverAdapter", () => ({
	getBookingsFromServer: vi.fn(() =>
		Promise.resolve({ statusCode: 200 as const, body: [] })
	),
	addBookingToServer: vi.fn((booking: unknown) =>
		Promise.resolve({ statusCode: 200 as const, body: booking })
	),
	updateBookingOnServer: vi.fn((booking: unknown) =>
		Promise.resolve({ statusCode: 200 as const, body: booking })
	),
	deleteBookingFromServer: vi.fn(() =>
		Promise.resolve({ statusCode: 200 as const })
	),
}))

expect.extend(matchers)

vi.setSystemTime(new Date(`${mockedToday}T${mockedCurrentTime}:00`))

afterEach(async () => {
	if (typeof document !== "undefined") {
		cleanup()
	}

	const { resetStore } = await import("../store")
	resetStore()
})
