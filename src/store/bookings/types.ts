import type { BookingInfo, YearMonthDay } from "../../types/types"

export type BookingsState = {
	activeDate: YearMonthDay
	bookingsByDate: BookingsByDate
	isMutationPending: boolean
}

export type BookingsList = Array<BookingInfo> | BookingsLoading | BookingsError

export type BookingsByDate = Partial<Record<YearMonthDay, BookingsList>>

export enum BookingsStatus {
	LOADING = "LOADING",
	ERROR = "ERROR",
}

export type BookingsLoading = {
	status: BookingsStatus.LOADING
}

export type BookingsError = {
	status: BookingsStatus.ERROR
	message: string
}

export enum BookingsThunkType {
	LOAD_FOR_DAY = "bookings/loadBookingsForDay",
	RETRY_LOAD_FOR_DAY = "bookings/retryLoadBookingsForDay",
	ADD = "bookings/addBooking",
	UPDATE = "bookings/updateBooking",
	DELETE = "bookings/deleteBooking",
}
