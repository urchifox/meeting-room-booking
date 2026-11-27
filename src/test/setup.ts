import * as matchers from "@testing-library/jest-dom/matchers"
import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { expect } from "vitest"

import { mockedCurrentTime, mockedToday } from "./mocks"

expect.extend(matchers)

vi.setSystemTime(new Date(`${mockedToday}T${mockedCurrentTime}:00`))

afterEach(async () => {
	if (typeof document === "undefined") {
		return
	}

	cleanup()

	const { resetStore } = await import("../store")
	resetStore()
})
