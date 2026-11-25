import type { BookingInfo, YearMonthDay } from "../types/types"

export const defaultDate = "2026-11-19" satisfies YearMonthDay
export const otherDate = "2026-12-01" satisfies YearMonthDay

export const bookingOnMorning = {
	id: "1",
	date: defaultDate,
	timeRange: { start: "10:00", end: "11:00" },
	title: "Morning",
} satisfies BookingInfo

export const bookingOnLunch = {
	id: "2",
	date: defaultDate,
	timeRange: { start: "13:00", end: "14:00" },
	title: "Lunch",
} satisfies BookingInfo

export const bookingOnEvening = {
	id: "3",
	date: defaultDate,
	timeRange: { start: "17:00", end: "18:00" },
	title: "Evening",
} satisfies BookingInfo

export const bookingsOnDefaultDay = [
	bookingOnMorning,
] satisfies Array<BookingInfo>

export function makeBookingOnDate(
	booking: BookingInfo,
	bookingDate: YearMonthDay
): BookingInfo {
	return { ...booking, date: bookingDate }
}
