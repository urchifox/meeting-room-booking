import { HttpResponse, delay, http } from "msw"

import { getToday } from "../domain/date"
import type { BookingInfo } from "../types/types"
import { seedBookings } from "./mockBookings"

const BOOKING_NOT_FOUND = "Booking was not found"
const BOOKING_ALREADY_EXISTS = "A booking with this id already exists"

const bookings: Array<BookingInfo> = seedBookings.map(copyBooking)

function copyBooking(booking: BookingInfo): BookingInfo {
	const copy: BookingInfo = {
		id: booking.id,
		date: booking.date,
		timeRange: {
			start: booking.timeRange.start,
			end: booking.timeRange.end,
		},
	}

	if (booking.title !== undefined) {
		copy.title = booking.title
	}

	return copy
}

export function resetBookings(): void {
	bookings.length = 0
	bookings.push(...seedBookings.map(copyBooking))
}

const BOOKINGS_PATH = "https://mrb-api/bookings"
const MOCK_LATENCY_MS = 300

export const handlers = [
	http.get(BOOKINGS_PATH, async ({ request }) => {
		const date = new URL(request.url).searchParams.get("date") ?? getToday()
		const body = bookings
			.filter((booking) => booking.date === date)
			.map(copyBooking)

		await delay(MOCK_LATENCY_MS)
		return HttpResponse.json(body)
	}),

	http.post(BOOKINGS_PATH, async ({ request }) => {
		const booking = (await request.json()) as BookingInfo
		const isExistingBooking = bookings.some((item) => item.id === booking.id)
		if (isExistingBooking) {
			await delay(MOCK_LATENCY_MS)
			return HttpResponse.json(
				{ message: BOOKING_ALREADY_EXISTS },
				{ status: 409 }
			)
		}

		const storedBooking = copyBooking(booking)
		bookings.push(storedBooking)

		await delay(MOCK_LATENCY_MS)
		return HttpResponse.json(copyBooking(storedBooking))
	}),

	http.put(BOOKINGS_PATH, async ({ request }) => {
		const booking = (await request.json()) as BookingInfo
		const index = bookings.findIndex((item) => item.id === booking.id)
		if (index === -1) {
			await delay(MOCK_LATENCY_MS)
			return HttpResponse.json({ message: BOOKING_NOT_FOUND }, { status: 404 })
		}

		const storedBooking = copyBooking(booking)
		bookings[index] = storedBooking

		await delay(MOCK_LATENCY_MS)
		return HttpResponse.json(copyBooking(storedBooking))
	}),

	http.delete(BOOKINGS_PATH, async ({ request }) => {
		const id = (await request.json()) as string
		const index = bookings.findIndex((item) => item.id === id)
		if (index === -1) {
			await delay(MOCK_LATENCY_MS)
			return HttpResponse.json({ message: BOOKING_NOT_FOUND }, { status: 404 })
		}

		bookings.splice(index, 1)

		await delay(MOCK_LATENCY_MS)
		return HttpResponse.json({ message: "Booking deleted" }, { status: 200 })
	}),
]
