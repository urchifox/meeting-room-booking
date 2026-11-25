import * as matchers from "@testing-library/jest-dom/matchers"
import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { expect } from "vitest"

expect.extend(matchers)

afterEach(async () => {
	if (typeof document === "undefined") {
		return
	}

	cleanup()

	const { resetStore } = await import("../store")
	resetStore()
})
