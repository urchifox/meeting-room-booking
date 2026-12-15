import { setupServer } from "msw/node"

import {
	addBookingToServer,
	deleteBookingFromServer,
	getBookingsFromServer,
	updateBookingOnServer,
} from "../services/serverAdapter"
import { mockedToday } from "../test/mocks"
import type { BookingInfo } from "../types/types"
import { seedBookings } from "./mockBookings"
import { handlers, resetBookings } from "./serverHandlers"

vi.unmock("../services/serverAdapter")

const booking = {
	id: "server-test",
	date: "2026-10-28",
	timeRange: { start: "17:00", end: "18:00" },
	title: "Server test",
} satisfies BookingInfo

const moved = {
	id: booking.id,
	date: "2026-10-30",
	timeRange: { start: "17:00", end: "17:30" },
} satisfies BookingInfo

const emptyDate = "2026-12-01"

type AddBookingResult = Awaited<ReturnType<typeof addBookingToServer>>

function createdBooking(result: AddBookingResult): BookingInfo {
	if (result.statusCode !== 200) {
		throw new Error("Expected the booking to be created")
	}
	return result.body
}

const server = setupServer(...handlers)

describe("serverHandlers", () => {
	beforeAll(() => {
		server.listen({ onUnhandledRequest: "error" })
	})

	afterEach(() => {
		resetBookings()
		server.resetHandlers()
	})

	afterAll(() => {
		server.close()
	})

	describe("get bookings", () => {
		it("returns the seeded bookings for today", async () => {
			const listed = await getBookingsFromServer(mockedToday)

			expect(listed).toEqual({
				statusCode: 200,
				body: seedBookings,
			})
		})

		it("returns an empty list when the date has no bookings", async () => {
			const listed = await getBookingsFromServer(emptyDate)

			expect(listed).toEqual({
				statusCode: 200,
				body: [],
			})
		})

		it("returns a copy of each stored booking", async () => {
			const listed = await getBookingsFromServer(mockedToday)
			listed.body[0].title = "changed by caller"

			const again = await getBookingsFromServer(mockedToday)

			expect(again).toEqual({
				statusCode: 200,
				body: seedBookings,
			})
		})
	})

	describe("add booking", () => {
		it("returns the booking that was sent", async () => {
			const created = await addBookingToServer(booking)

			expect(created).toEqual({
				statusCode: 200,
				body: booking,
			})
		})

		it("keeps the stored booking when the caller changes the response", async () => {
			const returned = createdBooking(await addBookingToServer(booking))
			returned.title = "changed by caller"

			const listed = await getBookingsFromServer(booking.date)

			expect(listed).toEqual({
				statusCode: 200,
				body: [booking],
			})
		})

		it("returns a conflict when the id already exists", async () => {
			await addBookingToServer(booking)

			const duplicate = await addBookingToServer(booking)

			expect(duplicate).toEqual({
				statusCode: 409,
				message: "A booking with this id already exists",
			})
		})

		it("does not store a second booking when the id already exists", async () => {
			await addBookingToServer(booking)
			await addBookingToServer(booking)

			const listed = await getBookingsFromServer(booking.date)

			expect(listed).toEqual({
				statusCode: 200,
				body: [booking],
			})
		})
	})

	describe("update booking", () => {
		it("returns the moved booking", async () => {
			await addBookingToServer(booking)

			const updated = await updateBookingOnServer(moved)

			expect(updated).toEqual({
				statusCode: 200,
				body: moved,
			})
		})

		it("removes the booking from the previous day", async () => {
			await addBookingToServer(booking)
			await updateBookingOnServer(moved)

			const previousDay = await getBookingsFromServer(booking.date)

			expect(previousDay).toEqual({
				statusCode: 200,
				body: [],
			})
		})

		it("lists the booking on the day it was moved to", async () => {
			await addBookingToServer(booking)
			await updateBookingOnServer(moved)

			const nextDay = await getBookingsFromServer(moved.date)

			expect(nextDay).toEqual({
				statusCode: 200,
				body: [moved],
			})
		})

		it("returns not found when the booking is missing", async () => {
			const missing = await updateBookingOnServer({
				...booking,
				id: "missing-booking",
			})

			expect(missing).toEqual({
				statusCode: 404,
				message: "Booking was not found",
			})
		})
	})

	describe("delete booking", () => {
		it("deletes a booking", async () => {
			await addBookingToServer(booking)

			const removed = await deleteBookingFromServer(booking.id)

			expect(removed).toEqual({ statusCode: 200 })
		})

		it("leaves the day without the deleted booking", async () => {
			await addBookingToServer(booking)
			await deleteBookingFromServer(booking.id)

			const listed = await getBookingsFromServer(booking.date)

			expect(listed).toEqual({
				statusCode: 200,
				body: [],
			})
		})

		it("returns not found when the booking is missing", async () => {
			const missing = await deleteBookingFromServer(booking.id)

			expect(missing).toEqual({
				statusCode: 404,
				message: "Booking was not found",
			})
		})
	})
})
