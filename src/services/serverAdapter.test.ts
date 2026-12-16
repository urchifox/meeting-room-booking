import type { BookingInfo } from "../types/types"
import {
	addBookingToServer,
	deleteBookingFromServer,
	getBookingsFromServer,
	updateBookingOnServer,
} from "./serverAdapter"

vi.unmock("./serverAdapter")

const booking = {
	id: "server-test",
	date: "2026-10-28",
	timeRange: { start: "17:00", end: "18:00" },
	title: "Server test",
} satisfies BookingInfo

const headers = { "Content-Type": "application/json" }
const bookingsUrl = "https://mrb-api/bookings"

function jsonResponse(status: number, body: unknown): Response {
	return new Response(JSON.stringify(body), { status, headers })
}

function installFetch(createResponse: () => Response): ReturnType<typeof vi.fn>
function installFetch(error: Error): ReturnType<typeof vi.fn>
function installFetch(
	outcome: (() => Response) | Error
): ReturnType<typeof vi.fn> {
	const fetchMock = vi.fn(() =>
		outcome instanceof Error
			? Promise.reject(outcome)
			: Promise.resolve(outcome())
	)
	vi.stubGlobal("fetch", fetchMock)
	return fetchMock
}

afterEach(() => {
	vi.unstubAllGlobals()
})

describe("serverAdapter", () => {
	describe("getBookingsFromServer", () => {
		it("requests bookings for a date and returns them", async () => {
			const bookings = [booking]
			const fetchMock = installFetch(() => jsonResponse(200, bookings))

			await expect(getBookingsFromServer(booking.date)).resolves.toEqual({
				statusCode: 200,
				body: bookings,
			})
			expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
				`${bookingsUrl}?date=${booking.date}`,
				{ headers }
			)
		})

		it("throws the server message when bookings cannot be loaded", async () => {
			installFetch(() =>
				jsonResponse(404, { message: "Booking was not found" })
			)

			await expect(getBookingsFromServer(booking.date)).rejects.toThrow(
				"Booking was not found"
			)
		})

		it("throws when the server returns an unexpected status", async () => {
			installFetch(() => jsonResponse(500, { message: "unavailable" }))

			await expect(getBookingsFromServer(booking.date)).rejects.toThrow(
				"Unexpected status 500"
			)
		})

		it("throws when a successful response body is not valid JSON", async () => {
			installFetch(() => new Response("not-json", { status: 200 }))

			await expect(getBookingsFromServer(booking.date)).rejects.toThrow(
				"Response body is missing or not valid JSON"
			)
		})

		it("throws when a successful response body is null", async () => {
			installFetch(() => jsonResponse(200, null))

			await expect(getBookingsFromServer(booking.date)).rejects.toThrow(
				"Response body is missing or not valid JSON"
			)
		})
	})

	describe("addBookingToServer", () => {
		it("posts the booking and returns the created record", async () => {
			const fetchMock = installFetch(() => jsonResponse(200, booking))

			await expect(addBookingToServer(booking)).resolves.toEqual({
				statusCode: 200,
				body: booking,
			})
			expect(fetchMock).toHaveBeenCalledExactlyOnceWith(bookingsUrl, {
				method: "POST",
				body: JSON.stringify(booking),
				headers,
			})
		})

		it("returns a conflict when the id already exists", async () => {
			installFetch(() =>
				jsonResponse(409, {
					message: "A booking with this id already exists",
				})
			)

			await expect(addBookingToServer(booking)).resolves.toEqual({
				statusCode: 409,
				message: "A booking with this id already exists",
			})
		})

		it("throws when adding a booking is not found", async () => {
			installFetch(() =>
				jsonResponse(404, { message: "Booking was not found" })
			)

			await expect(addBookingToServer(booking)).rejects.toThrow(
				"Booking was not found"
			)
		})

		it("uses the status when the conflict has no message", async () => {
			installFetch(() => jsonResponse(409, { ok: false }))

			await expect(addBookingToServer(booking)).resolves.toEqual({
				statusCode: 409,
				message: "HTTP 409",
			})
		})

		it("uses the status when the conflict message is empty", async () => {
			installFetch(() => jsonResponse(409, { message: "" }))

			await expect(addBookingToServer(booking)).resolves.toEqual({
				statusCode: 409,
				message: "HTTP 409",
			})
		})

		it("uses the status when the body is not JSON", async () => {
			installFetch(() => new Response("nope", { status: 409 }))

			await expect(addBookingToServer(booking)).resolves.toEqual({
				statusCode: 409,
				message: "HTTP 409",
			})
		})
	})

	describe("updateBookingOnServer", () => {
		it("puts the booking and returns the updated record", async () => {
			const updated = {
				...booking,
				date: "2026-10-30",
				timeRange: { start: "17:00", end: "17:30" },
			} satisfies BookingInfo
			const fetchMock = installFetch(() => jsonResponse(200, updated))

			await expect(updateBookingOnServer(updated)).resolves.toEqual({
				statusCode: 200,
				body: updated,
			})
			expect(fetchMock).toHaveBeenCalledExactlyOnceWith(bookingsUrl, {
				method: "PUT",
				body: JSON.stringify(updated),
				headers,
			})
		})

		it("returns not found when the booking is missing", async () => {
			installFetch(() =>
				jsonResponse(404, { message: "Booking was not found" })
			)

			await expect(updateBookingOnServer(booking)).resolves.toEqual({
				statusCode: 404,
				message: "Booking was not found",
			})
		})

		it("uses the status when a not-found message is empty", async () => {
			installFetch(() => jsonResponse(404, { message: "" }))

			await expect(updateBookingOnServer(booking)).resolves.toEqual({
				statusCode: 404,
				message: "HTTP 404",
			})
		})

		it("throws when an update conflicts", async () => {
			installFetch(() =>
				jsonResponse(409, {
					message: "A booking with this id already exists",
				})
			)

			await expect(updateBookingOnServer(booking)).rejects.toThrow(
				"A booking with this id already exists"
			)
		})
	})

	describe("deleteBookingFromServer", () => {
		it("deletes by id and returns only the status", async () => {
			const fetchMock = installFetch(() =>
				jsonResponse(200, { message: "Booking deleted" })
			)

			await expect(deleteBookingFromServer(booking.id)).resolves.toEqual({
				statusCode: 200,
			})
			expect(fetchMock).toHaveBeenCalledExactlyOnceWith(bookingsUrl, {
				method: "DELETE",
				body: JSON.stringify(booking.id),
				headers,
			})
		})

		it("returns not found when the booking is missing", async () => {
			installFetch(() =>
				jsonResponse(404, { message: "Booking was not found" })
			)

			await expect(deleteBookingFromServer(booking.id)).resolves.toEqual({
				statusCode: 404,
				message: "Booking was not found",
			})
		})

		it("throws when a delete conflicts", async () => {
			installFetch(() =>
				jsonResponse(409, {
					message: "A booking with this id already exists",
				})
			)

			await expect(deleteBookingFromServer(booking.id)).rejects.toThrow(
				"A booking with this id already exists"
			)
		})
	})
})
