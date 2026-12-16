import type { BookingInfo } from "../../types/types"
import {
	type BookingsError,
	type BookingsList,
	type BookingsLoading,
	BookingsStatus,
} from "./types"

export function isBooking(
	item: BookingInfo | BookingsLoading | BookingsError | undefined
): item is BookingInfo {
	return typeof item === "object" && item !== null && "id" in item
}

export function isBookingsLoading(
	value: BookingsList | null | undefined
): value is BookingsLoading {
	return (
		typeof value === "object" &&
		value !== null &&
		"status" in value &&
		value.status === BookingsStatus.LOADING
	)
}

export function isBookingsError(
	value: BookingsList | null | undefined
): value is BookingsError {
	return (
		typeof value === "object" &&
		value !== null &&
		"status" in value &&
		value.status === BookingsStatus.ERROR
	)
}
