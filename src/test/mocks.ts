import type { BookingInfo, HourMinute, YearMonthDay } from "../types/types"

export const mockedToday = "2026-11-19" satisfies YearMonthDay
export const mockedCurrentTime = "09:00" satisfies HourMinute
export const mockedTomorrow = "2026-12-01" satisfies YearMonthDay
export const mockedYesterday = "2026-11-18" satisfies YearMonthDay

export const bookingOnMorning = {
	id: "1",
	date: mockedToday,
	timeRange: { start: "10:00", end: "11:00" },
	title: "Morning",
} satisfies BookingInfo

export const bookingOnLunch = {
	id: "2",
	date: mockedToday,
	timeRange: { start: "13:00", end: "14:00" },
	title: "Lunch",
} satisfies BookingInfo

export const bookingOnEvening = {
	id: "3",
	date: mockedToday,
	timeRange: { start: "17:00", end: "18:00" },
	title: "Evening",
} satisfies BookingInfo

export const bookingsOnMockedToday = [
	bookingOnMorning,
] satisfies Array<BookingInfo>

export function makeBookingOnDate(
	booking: BookingInfo,
	bookingDate: YearMonthDay
): BookingInfo {
	return { ...booking, date: bookingDate }
}
