import type { BookingInfo, HourMinute, YearMonthDay } from "../types/types"

export const mockedToday = "2026-11-19" satisfies YearMonthDay
export const mockedCurrentTime = "09:00" satisfies HourMinute
export const mockedTomorrow = "2026-11-20" satisfies YearMonthDay
export const mockedYesterday = "2026-11-18" satisfies YearMonthDay

export const bookingOnMorning: BookingInfo = {
	id: "1",
	date: mockedToday,
	timeRange: { start: "10:00", end: "11:00" },
	title: "Morning",
}

export const bookingOnLunch: BookingInfo = {
	id: "2",
	date: mockedToday,
	timeRange: { start: "13:00", end: "14:00" },
	title: "Lunch",
}

export const bookingOnEvening: BookingInfo = {
	id: "3",
	date: mockedToday,
	timeRange: { start: "17:00", end: "18:00" },
	title: "Evening",
}

export const bookingsOnMockedToday: Array<BookingInfo> = [bookingOnMorning]

export function makeBookingOnDate(
	booking: BookingInfo,
	bookingDate: YearMonthDay
): BookingInfo {
	return { ...booking, date: bookingDate }
}
