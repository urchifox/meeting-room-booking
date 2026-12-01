import { getErrorMessage } from "./error"

describe("getErrorMessage", () => {
	it.each([
		{
			error: ["Date is in the past", "Time is in the past"],
			expected: "Date is in the past\nTime is in the past",
		},
		{
			error: "offline",
			expected: "offline",
		},
		{
			error: new Error("network failed"),
			expected: "network failed",
		},
		{
			error: { message: "request aborted" },
			expected: "request aborted",
		},
		{
			error: null,
			expected: "Unknown error",
		},
		{
			error: { message: 123 },
			expected: "Unknown error",
		},
	])("returns $expected for $error", ({ error, expected }) => {
		expect(getErrorMessage(error)).toBe(expected)
	})
})
