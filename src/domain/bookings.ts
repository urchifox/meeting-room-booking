import {
	addBookingToServer,
	deleteBookingFromServer,
	getBookingsFromServer,
	updateBookingOnServer,
} from "../services/serverAdapter"
import type {
	BookingCreationInfo,
	BookingInfo,
	HourMinute,
	ValidationResult,
	YearMonthDay,
} from "../types/types"
import { isValidDateFormat, isValidForBooking } from "./validation"

function convertServerResponceToValidationResult(
	response: { statusCode: 200 } | { statusCode: 404 | 409; message: string }
): ValidationResult {
	if (response.statusCode === 200) {
		return { valid: true }
	}

	return {
		valid: false,
		errors: [response.message],
		isServerError: true,
	}
}

export async function getBookings(date: string): Promise<Array<BookingInfo>> {
	const response = await getBookingsFromServer(date)
	return response.body
}

export function sortBookings(bookings: Array<BookingInfo>): Array<BookingInfo> {
	return [...bookings].sort((a, b) => {
		if (a.date !== b.date) {
			return a.date.localeCompare(b.date)
		}
		return a.timeRange.start.localeCompare(b.timeRange.start)
	})
}

export function excludeBooking(
	bookings: Array<BookingInfo>,
	id: BookingInfo["id"]
): Array<BookingInfo> {
	return [...bookings].filter((booking) => booking.id !== id)
}

export function createBooking(
	data: BookingCreationInfo,
	id?: BookingInfo["id"]
):
	| { errors: Array<string>; booking: null }
	| { errors: null; booking: BookingInfo } {
	const validationResult = isValidDateFormat({
		date: data.date,
		start: data.start,
		end: data.end,
	})

	if (!validationResult.valid) {
		return { errors: validationResult.errors, booking: null }
	}

	const booking: BookingInfo = {
		id: id ?? crypto.randomUUID(),
		date: data.date as YearMonthDay,
		timeRange: {
			start: data.start as HourMinute,
			end: data.end as HourMinute,
		},
		title: data.title === "" ? undefined : data.title,
	}

	return { errors: null, booking }
}

export async function tryAddBooking({
	booking,
	otherBookings,
	today,
	currentTime,
}: {
	booking: BookingInfo
	otherBookings: Array<BookingInfo>
	today: YearMonthDay
	currentTime: HourMinute
}): Promise<ValidationResult> {
	const validationResult = isValidForBooking({
		today,
		currentTime,
		date: booking.date,
		timeRange: booking.timeRange,
		otherBookings,
	})

	if (!validationResult.valid) {
		return Promise.resolve(validationResult)
	}

	const response = await addBookingToServer(booking)
	return convertServerResponceToValidationResult(response)
}

export async function tryUpdateBooking({
	booking,
	otherBookings,
	today,
	currentTime,
}: {
	booking: BookingInfo
	otherBookings: Array<BookingInfo>
	today: YearMonthDay
	currentTime: HourMinute
}): Promise<ValidationResult> {
	const validationResult = isValidForBooking({
		today,
		currentTime,
		date: booking.date,
		timeRange: booking.timeRange,
		otherBookings,
	})

	if (!validationResult.valid) {
		return Promise.resolve(validationResult)
	}

	const response = await updateBookingOnServer(booking)
	return convertServerResponceToValidationResult(response)
}

export async function tryDeleteBooking(id: string): Promise<ValidationResult> {
	const response = await deleteBookingFromServer(id)
	return convertServerResponceToValidationResult(response)
}
