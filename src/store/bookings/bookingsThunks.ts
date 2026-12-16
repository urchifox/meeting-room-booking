import {
	type ThunkDispatch,
	type UnknownAction,
	createAsyncThunk,
} from "@reduxjs/toolkit"

import type { RootState } from ".."
import {
	excludeBooking,
	getBookings,
	tryAddBooking,
	tryDeleteBooking,
	tryUpdateBooking,
} from "../../domain/bookings"
import { getCurrentTime, getToday } from "../../domain/date"
import { isServerErrorResult } from "../../types/typeGuards"
import type {
	BookingInfo,
	ValidationResult,
	YearMonthDay,
} from "../../types/types"
import { getErrorMessage } from "../../ui/utils/error"
import {
	bookingsSlice,
	selectBookingById,
	selectBookingsByDay,
} from "./bookingsSlice"
import { isBookingsError, isBookingsLoading } from "./typeGuards"
import { type BookingsList, BookingsStatus, BookingsThunkType } from "./types"

const pendingLoads = new Map<YearMonthDay, Promise<Array<BookingInfo>>>()

export function clearPendingLoads(): void {
	pendingLoads.clear()
}

export const loadBookingsForDay = createAsyncThunk<
	Array<BookingInfo>,
	{
		date: YearMonthDay
		force?: true
	},
	{ state: RootState; rejectValue: string }
>(
	BookingsThunkType.LOAD_FOR_DAY,
	async ({ date, force }, { getState, dispatch, rejectWithValue, signal }) => {
		const onFulfilled = (result: BookingsList) => {
			onLoadFulfilled({
				result,
				date,
				dispatch,
				getState,
				aborted: signal.aborted,
			})
		}

		try {
			const bookings = await (async function () {
				const storedBookings = selectBookingsByDay(getState(), date)
				if (force !== true && Array.isArray(storedBookings)) {
					return storedBookings
				}

				const existedPromise = pendingLoads.get(date)
				if (existedPromise !== undefined) {
					return await existedPromise
				}

				dispatch(
					bookingsSlice.actions.setBookingsForDate({
						date,
						bookings: { status: BookingsStatus.LOADING },
					})
				)

				const newPromise = getBookings(date)
				pendingLoads.set(date, newPromise)
				const newBookings = await newPromise
				pendingLoads.delete(date)
				return newBookings
			})()

			onFulfilled(bookings)
			return bookings
		} catch (error) {
			pendingLoads.delete(date)
			const message = getErrorMessage(error)
			onFulfilled({ status: BookingsStatus.ERROR, message })
			return rejectWithValue(`Failed to load bookings: ${message}`)
		}
	}
)

function onLoadFulfilled({
	result,
	date,
	dispatch,
	getState,
	aborted,
}: {
	result: BookingsList
	date: YearMonthDay
	dispatch: ThunkDispatch<RootState, unknown, UnknownAction>
	getState: () => RootState
	aborted: boolean
}) {
	if (aborted) {
		if (!isBookingsLoading(selectBookingsByDay(getState(), date))) {
			return
		}
		if (Array.isArray(result)) {
			dispatch(
				bookingsSlice.actions.setBookingsForDate({
					date,
					bookings: result,
				})
			)
		} else {
			dispatch(bookingsSlice.actions.removeBookingsForDate(date))
		}
	} else {
		dispatch(
			bookingsSlice.actions.setBookingsForDate({
				date,
				bookings: result,
			})
		)
	}
}

export const retryLoadBookingsForDay = createAsyncThunk<
	Array<BookingInfo>,
	YearMonthDay,
	{ state: RootState; rejectValue: string }
>(BookingsThunkType.RETRY_LOAD_FOR_DAY, (date, { dispatch }) => {
	dispatch(bookingsSlice.actions.removeBookingsForDate(date))
	return dispatch(loadBookingsForDay({ date })).unwrap()
})

export const addBooking = createAsyncThunk<
	ValidationResult,
	BookingInfo,
	{ state: RootState; rejectValue: Array<string> | string }
>(
	BookingsThunkType.ADD,
	async (booking, { dispatch, rejectWithValue, getState }) => {
		const otherBookings = await getOtherBookings({
			booking,
			dispatch,
			getState,
		})
		if (typeof otherBookings === "string") {
			return rejectWithValue(otherBookings)
		}

		try {
			const result = await tryAddBooking({
				booking,
				otherBookings,
				today: getToday(),
				currentTime: getCurrentTime(),
			})
			if (!result.valid) {
				await reloadAfterServerError({
					result,
					state: getState(),
					booking,
					dispatch,
				})
				return rejectWithValue(result.errors)
			}
			dispatch(bookingsSlice.actions.addBooking(booking))
			return result
		} catch (error) {
			return rejectWithValue(`Failed to add booking: ${getErrorMessage(error)}`)
		}
	},
	{
		condition: (_, { getState }) => !getState().bookings.isMutationPending,
	}
)

export const updateBooking = createAsyncThunk<
	ValidationResult,
	BookingInfo,
	{ state: RootState; rejectValue: Array<string> | string }
>(
	BookingsThunkType.UPDATE,
	async (booking, { dispatch, rejectWithValue, getState }) => {
		const otherBookings = await getOtherBookings({
			booking,
			dispatch,
			getState,
		})
		if (typeof otherBookings === "string") {
			return rejectWithValue(otherBookings)
		}

		try {
			const result = await tryUpdateBooking({
				booking,
				otherBookings,
				today: getToday(),
				currentTime: getCurrentTime(),
			})
			if (!result.valid) {
				await reloadAfterServerError({
					result,
					state: getState(),
					booking,
					dispatch,
				})
				return rejectWithValue(result.errors)
			}
			dispatch(bookingsSlice.actions.updateBooking(booking))
			return result
		} catch (error) {
			return rejectWithValue(
				`Failed to update booking: ${getErrorMessage(error)}`
			)
		}
	},
	{
		condition: (_, { getState }) => !getState().bookings.isMutationPending,
	}
)

async function getOtherBookings({
	booking,
	dispatch,
	getState,
}: {
	booking: BookingInfo
	dispatch: ThunkDispatch<RootState, unknown, UnknownAction>
	getState: () => RootState
}) {
	let bookingsOfDate = selectBookingsByDay(getState(), booking.date)

	if (!Array.isArray(bookingsOfDate)) {
		await dispatch(loadBookingsForDay({ date: booking.date }))
		bookingsOfDate = selectBookingsByDay(getState(), booking.date)
		if (!Array.isArray(bookingsOfDate)) {
			return isBookingsError(bookingsOfDate)
				? `Bookings not found: ${bookingsOfDate.message}`
				: "Bookings not found"
		}
	}

	const otherBookings = excludeBooking(bookingsOfDate, booking.id)
	return otherBookings
}

export const deleteBooking = createAsyncThunk<
	ValidationResult,
	BookingInfo["id"],
	{ state: RootState; rejectValue: Array<string> | string }
>(
	BookingsThunkType.DELETE,
	async (id, { dispatch, rejectWithValue, getState }) => {
		try {
			const result = await tryDeleteBooking(id)
			if (!result.valid) {
				await reloadAfterServerError({
					result,
					state: getState(),
					booking: selectBookingById(getState(), id),
					dispatch,
				})
				return rejectWithValue(result.errors)
			}
			dispatch(bookingsSlice.actions.deleteBooking(id))
			return result
		} catch (error) {
			return rejectWithValue(
				`Failed to delete booking: ${getErrorMessage(error)}`
			)
		}
	},
	{
		condition: (_, { getState }) => !getState().bookings.isMutationPending,
	}
)

async function reloadAfterServerError({
	result,
	state,
	booking,
	dispatch,
}: {
	result: ValidationResult
	state: RootState
	booking: BookingInfo | null
	dispatch: ThunkDispatch<RootState, unknown, UnknownAction>
}): Promise<void> {
	if (!isServerErrorResult(result)) {
		return
	}

	const uniqueDates = [...new Set(datesToReload(state, booking))]
	await Promise.all(
		uniqueDates.map((date) =>
			dispatch(loadBookingsForDay({ date, force: true }))
				.unwrap()
				.catch(() => undefined)
		)
	)
}

function datesToReload(
	state: RootState,
	booking: BookingInfo | null
): Array<YearMonthDay> {
	if (booking === null) {
		return []
	}

	const storedBooking = selectBookingById(state, booking.id)
	if (storedBooking === null || storedBooking.date === booking.date) {
		return [booking.date]
	}
	return [storedBooking.date, booking.date]
}
