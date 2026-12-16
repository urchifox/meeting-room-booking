import {
	BookingsStatus,
	activateDate,
	addBooking,
	deleteBooking,
	loadBookingsForDay,
	retryLoadBookingsForDay,
	selectActiveDate,
	selectBookingsByDay,
	updateBooking,
} from "."
import { resetStore, store } from ".."
import {
	getBookings,
	sortBookings,
	tryAddBooking,
	tryDeleteBooking,
	tryUpdateBooking,
} from "../../domain/bookings"
import { createDeferred } from "../../test/helpers"
import {
	bookingOnEvening,
	bookingOnLunch,
	bookingOnMorning,
	bookingsOnMockedToday,
	makeBookingOnDate,
	mockedCurrentTime,
	mockedToday,
	mockedTomorrow,
} from "../../test/mocks"
import {
	type MockGetBookingsProps,
	mockGetBookings,
} from "../../test/storeHelpers"
import type { BookingInfo, YearMonthDay } from "../../types/types"
import { selectBookingById } from "./bookingsSlice"
import type { BookingsError, BookingsState } from "./types"

vi.mock("../../domain/bookings", async () => {
	const actual = await vi.importActual<typeof import("../../domain/bookings")>(
		"../../domain/bookings"
	)
	return {
		...actual,
		getBookings: vi.fn(),
		sortBookings: vi.fn(actual.sortBookings),
		tryAddBooking: vi.fn(),
		tryDeleteBooking: vi.fn(),
		tryUpdateBooking: vi.fn(),
	}
})

const validationErrors = ["The selected time is already booked"]

function loadError(message: string): BookingsError {
	return { status: BookingsStatus.ERROR, message }
}

type LoadOptions = {
	date?: YearMonthDay
	setDay?: boolean
	force?: true
}

function dispatchActivateDate(date: YearMonthDay) {
	return store.dispatch(activateDate(date))
}

function dispatchLoadBookings(date: YearMonthDay, force?: true) {
	return store.dispatch(loadBookingsForDay({ date, force }))
}

function dispatchRetryLoadBookings(date: YearMonthDay) {
	return store.dispatch(retryLoadBookingsForDay(date))
}

function dispatchAddBooking(booking: BookingInfo) {
	return store.dispatch(addBooking(booking))
}

function dispatchUpdateBooking(booking: BookingInfo) {
	return store.dispatch(updateBooking(booking))
}

function dispatchDeleteBooking(id: BookingInfo["id"]) {
	return store.dispatch(deleteBooking(id))
}

type LoadResult = ReturnType<typeof dispatchLoadBookings>

function load(props: LoadOptions & MockGetBookingsProps): LoadResult {
	const { date = mockedToday, setDay = false, force, ...rest } = props
	mockGetBookings(rest)
	if (setDay) {
		dispatchActivateDate(date)
	}
	return dispatchLoadBookings(date, force)
}

async function loadWithError({
	date = mockedToday,
	setDay = false,
}: LoadOptions = {}) {
	await load({ error: new Error("offline"), date, setDay })
		.unwrap()
		.catch(() => undefined)
}

function expectState(expectedState: BookingsState) {
	const state = store.getState().bookings
	expect(state).toEqual(expectedState)
}

function expectActiveDate(expectedDate: YearMonthDay) {
	expect(selectActiveDate(store.getState())).toBe(expectedDate)
}

function expectBookingsOf(
	date: YearMonthDay,
	expectedBookings: Array<BookingInfo>
) {
	expect(selectBookingsByDay(store.getState(), date)).toEqual(expectedBookings)
}

describe("bookingsSlice", () => {
	beforeEach(() => {
		resetStore()
		vi.resetAllMocks()
	})

	describe("loadBookingsForDay", () => {
		it("stores sorted bookings and activates the requested day", async () => {
			const bookings = [bookingOnLunch, bookingOnMorning]
			const expectedBookings = [bookingOnMorning, bookingOnLunch]

			await load({ bookings, setDay: true }).unwrap()

			expect(getBookings).toHaveBeenCalledExactlyOnceWith(mockedToday)
			expect(sortBookings).toHaveBeenCalledExactlyOnceWith(bookings)
			expectState({
				activeDate: mockedToday,
				bookingsByDate: { [mockedToday]: expectedBookings },
				isMutationPending: false,
			})
		})

		it("marks the day as loading while the request is in flight", async () => {
			const { promise, resolve } = createDeferred<Array<BookingInfo>>()
			const request = load({ promise, setDay: true })

			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual({
				status: BookingsStatus.LOADING,
			})

			resolve(bookingsOnMockedToday)
			await request.unwrap()

			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})

		it("caches bookings when an aborted request still finishes successfully", async () => {
			const { promise, resolve } = createDeferred<Array<BookingInfo>>()
			const request = load({ promise, setDay: true })
			const settled = request.unwrap().then(
				() => ({ aborted: false }),
				(error: unknown) => ({ aborted: true, error })
			)

			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual({
				status: BookingsStatus.LOADING,
			})

			request.abort()
			resolve(bookingsOnMockedToday)

			await expect(settled).resolves.toMatchObject({
				aborted: true,
				error: { name: "AbortError" },
			})
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})

		it("clears loading when an aborted request fails", async () => {
			const { promise, reject } = createDeferred<Array<BookingInfo>>()
			const request = load({ promise, setDay: true })

			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual({
				status: BookingsStatus.LOADING,
			})

			request.abort()
			reject(new Error("offline"))

			await expect(request.unwrap()).rejects.toMatchObject({
				name: "AbortError",
			})
			expect(selectBookingsByDay(store.getState(), mockedToday)).toBeNull()
		})

		it("does not clear a successful load when an aborted twin finishes later", async () => {
			const { promise, resolve } = createDeferred<Array<BookingInfo>>()
			const first = load({ promise, setDay: true })
			const second = load({ promise: Promise.resolve([]) })

			first.abort()
			resolve(bookingsOnMockedToday)

			await expect(first.unwrap()).rejects.toMatchObject({
				name: "AbortError",
			})
			await second.unwrap()

			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})

		it("activates the day when an earlier same-day request was aborted", async () => {
			const bookingsOnOtherDay = [
				makeBookingOnDate(bookingOnLunch, mockedTomorrow),
			]
			await load({ bookings: bookingsOnMockedToday, setDay: true }).unwrap()

			const { promise, resolve } = createDeferred<Array<BookingInfo>>()
			const first = load({
				promise,
				date: mockedTomorrow,
				setDay: true,
			})
			const second = load({
				date: mockedTomorrow,
				setDay: true,
				promise: Promise.resolve([]),
			})

			first.abort()
			resolve(bookingsOnOtherDay)

			await expect(first.unwrap()).rejects.toMatchObject({
				name: "AbortError",
			})
			await second.unwrap()

			expect(getBookings).toHaveBeenCalledTimes(2)
			expectActiveDate(mockedTomorrow)
			expectBookingsOf(mockedTomorrow, bookingsOnOtherDay)
		})

		it("keeps earlier days and activates the newly requested day", async () => {
			const bookingsOnOtherDay = [
				makeBookingOnDate(bookingOnLunch, mockedTomorrow),
			]
			await load({ bookings: bookingsOnMockedToday, setDay: true }).unwrap()
			await load({
				bookings: bookingsOnOtherDay,
				date: mockedTomorrow,
				setDay: true,
			}).unwrap()

			expectState({
				activeDate: mockedTomorrow,
				bookingsByDate: {
					[mockedToday]: bookingsOnMockedToday,
					[mockedTomorrow]: bookingsOnOtherDay,
				},
				isMutationPending: false,
			})
		})

		it("returns a stored day without requesting it again", async () => {
			const bookingsOnOtherDay = [
				makeBookingOnDate(bookingOnMorning, mockedTomorrow),
			]
			await load({ bookings: [] }).unwrap()
			await load({
				bookings: bookingsOnOtherDay,
				date: mockedTomorrow,
				setDay: true,
			}).unwrap()

			await load({ setDay: true, promise: Promise.resolve([]) }).unwrap()

			expect(getBookings).toHaveBeenCalledTimes(2)
			expectBookingsOf(mockedToday, [])
			expectActiveDate(mockedToday)
		})

		it("loads from the server when force bypasses the cache", async () => {
			await load({ bookings: bookingsOnMockedToday }).unwrap()

			await load({ bookings: [bookingOnLunch], force: true }).unwrap()

			expect(getBookings).toHaveBeenCalledTimes(2)
			expect(getBookings).toHaveBeenLastCalledWith(mockedToday)
			expectBookingsOf(mockedToday, [bookingOnLunch])
		})

		it("shows loading while a forced reload replaces cached bookings", async () => {
			await load({ bookings: bookingsOnMockedToday }).unwrap()
			const { promise, resolve } = createDeferred<Array<BookingInfo>>()

			const request = load({ promise, force: true })

			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual({
				status: BookingsStatus.LOADING,
			})

			resolve([bookingOnLunch])
			await request.unwrap()

			expectBookingsOf(mockedToday, [bookingOnLunch])
		})

		it("shares one in-flight request for the same day", async () => {
			const { promise, resolve } = createDeferred<Array<BookingInfo>>()

			const first = load({ promise, setDay: true }).unwrap()
			const second = load({ promise: Promise.resolve([]) }).unwrap()
			resolve(bookingsOnMockedToday)

			await expect(Promise.all([first, second])).resolves.toEqual([
				bookingsOnMockedToday,
				bookingsOnMockedToday,
			])
			expect(getBookings).toHaveBeenCalledExactlyOnceWith(mockedToday)
		})

		it("activates the latest requested day when responses arrive out of order", async () => {
			const bookingsOnOtherDay = [
				makeBookingOnDate(bookingOnLunch, mockedTomorrow),
			]
			const defaultDayResponse = createDeferred<Array<BookingInfo>>()
			const otherDayResponse = createDeferred<Array<BookingInfo>>()

			const defaultDayLoad = load({
				promise: defaultDayResponse.promise,
				setDay: true,
			})
			const otherDayLoad = load({
				promise: otherDayResponse.promise,
				date: mockedTomorrow,
				setDay: true,
			})

			otherDayResponse.resolve(bookingsOnOtherDay)
			await otherDayLoad.unwrap()
			defaultDayResponse.resolve(bookingsOnMockedToday)
			await defaultDayLoad.unwrap()

			expectActiveDate(mockedTomorrow)
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
			expectBookingsOf(mockedTomorrow, bookingsOnOtherDay)
		})

		it("does not activate a day loaded with setDay false", async () => {
			await load({ bookings: bookingsOnMockedToday, setDay: true }).unwrap()
			await load({ bookings: [], date: mockedTomorrow }).unwrap()

			expectActiveDate(mockedToday)
			expectBookingsOf(mockedTomorrow, [])
		})

		it("rejects and marks the day as error when loading fails", async () => {
			await expect(
				load({ error: new Error("offline"), setDay: true }).unwrap()
			).rejects.toBe("Failed to load bookings: offline")
			expectState({
				activeDate: mockedToday,
				bookingsByDate: { [mockedToday]: loadError("offline") },
				isMutationPending: false,
			})
			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual(
				loadError("offline")
			)

			await load({ bookings: bookingsOnMockedToday }).unwrap()

			expect(getBookings).toHaveBeenCalledTimes(2)
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})

		it("keeps cached bookings when a later activated day fails to load", async () => {
			await load({ bookings: bookingsOnMockedToday, setDay: true }).unwrap()

			await expect(
				load({
					error: new Error("offline"),
					date: mockedTomorrow,
					setDay: true,
				}).unwrap()
			).rejects.toBe("Failed to load bookings: offline")
			expectState({
				activeDate: mockedTomorrow,
				bookingsByDate: {
					[mockedToday]: bookingsOnMockedToday,
					[mockedTomorrow]: loadError("offline"),
				},
				isMutationPending: false,
			})
			expect(selectBookingsByDay(store.getState(), mockedTomorrow)).toEqual(
				loadError("offline")
			)
		})

		it("clears error statuses when activating another day", async () => {
			await expect(
				load({ error: new Error("offline"), setDay: true }).unwrap()
			).rejects.toBe("Failed to load bookings: offline")
			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual(
				loadError("offline")
			)

			dispatchActivateDate(mockedTomorrow)

			expectActiveDate(mockedTomorrow)
			expect(selectBookingsByDay(store.getState(), mockedToday)).toBeNull()
		})
	})

	describe("retryLoadBookingsForDay", () => {
		it("clears an error and reloads the day", async () => {
			await loadWithError({ setDay: true })
			vi.mocked(getBookings).mockResolvedValueOnce(bookingsOnMockedToday)

			await dispatchRetryLoadBookings(mockedToday).unwrap()

			expect(getBookings).toHaveBeenCalledTimes(2)
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})

		it("rejects when the retried load fails again", async () => {
			await loadWithError({ setDay: true })
			vi.mocked(getBookings).mockRejectedValueOnce(new Error("still offline"))

			await expect(
				dispatchRetryLoadBookings(mockedToday).unwrap()
			).rejects.toMatchObject({
				message: "Failed to load bookings: still offline",
			})
			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual(
				loadError("still offline")
			)
		})
	})

	describe("addBooking", () => {
		it("stores a booking after validating against the other bookings of that day", async () => {
			vi.mocked(tryAddBooking).mockResolvedValue({ valid: true })
			await load({ bookings: [bookingOnMorning] }).unwrap()

			await dispatchAddBooking(bookingOnLunch).unwrap()

			expect(tryAddBooking).toHaveBeenCalledExactlyOnceWith({
				booking: bookingOnLunch,
				otherBookings: [bookingOnMorning],
				today: mockedToday,
				currentTime: mockedCurrentTime,
			})
			expectBookingsOf(mockedToday, [bookingOnMorning, bookingOnLunch])
		})

		it("excludes the booking id from the other bookings used for validation", async () => {
			const bookingWithExistingId = {
				...bookingOnEvening,
				id: bookingOnLunch.id,
			}
			vi.mocked(tryAddBooking).mockResolvedValue({ valid: true })
			await load({ bookings: [bookingOnMorning, bookingOnLunch] }).unwrap()

			await dispatchAddBooking(bookingWithExistingId).unwrap()

			expect(tryAddBooking).toHaveBeenCalledExactlyOnceWith({
				booking: bookingWithExistingId,
				otherBookings: [bookingOnMorning],
				today: mockedToday,
				currentTime: mockedCurrentTime,
			})
		})

		it("loads the day before validating when it is not stored yet", async () => {
			vi.mocked(getBookings).mockResolvedValueOnce([bookingOnLunch])
			vi.mocked(tryAddBooking).mockResolvedValue({ valid: true })

			await dispatchAddBooking(bookingOnMorning).unwrap()

			expect(getBookings).toHaveBeenCalledExactlyOnceWith(mockedToday)
			expect(tryAddBooking).toHaveBeenCalledExactlyOnceWith({
				booking: bookingOnMorning,
				otherBookings: [bookingOnLunch],
				today: mockedToday,
				currentTime: mockedCurrentTime,
			})
			expectActiveDate(mockedToday)
			expectBookingsOf(mockedToday, [bookingOnMorning, bookingOnLunch])
		})

		it("stores a booking for another day without activating it", async () => {
			const bookingOnOtherDay = makeBookingOnDate(
				bookingOnLunch,
				mockedTomorrow
			)
			vi.mocked(tryAddBooking).mockResolvedValue({ valid: true })
			await load({ bookings: bookingsOnMockedToday, setDay: true }).unwrap()
			vi.mocked(getBookings).mockResolvedValueOnce([])

			await dispatchAddBooking(bookingOnOtherDay).unwrap()

			expectActiveDate(mockedToday)
			expectBookingsOf(mockedTomorrow, [bookingOnOtherDay])
		})

		it("rejects without validating when the day cannot be loaded", async () => {
			vi.mocked(getBookings).mockRejectedValueOnce(new Error("offline"))

			await expect(dispatchAddBooking(bookingOnMorning).unwrap()).rejects.toBe(
				"Bookings not found: offline"
			)
			expect(tryAddBooking).not.toHaveBeenCalled()
			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual(
				loadError("offline")
			)
		})

		it("waits for an in-flight load before validating", async () => {
			const { promise, resolve } = createDeferred<Array<BookingInfo>>()
			vi.mocked(tryAddBooking).mockResolvedValue({ valid: true })

			const pendingLoad = load({ promise })
			const addPromise = dispatchAddBooking(bookingOnLunch).unwrap()

			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual({
				status: BookingsStatus.LOADING,
			})

			resolve([bookingOnMorning])
			await pendingLoad.unwrap()
			await addPromise

			expect(getBookings).toHaveBeenCalledExactlyOnceWith(mockedToday)
			expect(tryAddBooking).toHaveBeenCalledExactlyOnceWith({
				booking: bookingOnLunch,
				otherBookings: [bookingOnMorning],
				today: mockedToday,
				currentTime: mockedCurrentTime,
			})
			expectBookingsOf(mockedToday, [bookingOnMorning, bookingOnLunch])
		})

		it("retries a failed day before validating", async () => {
			vi.mocked(tryAddBooking).mockResolvedValue({ valid: true })
			await expect(load({ error: new Error("offline") }).unwrap()).rejects.toBe(
				"Failed to load bookings: offline"
			)
			vi.mocked(getBookings).mockResolvedValueOnce([bookingOnMorning])

			await dispatchAddBooking(bookingOnLunch).unwrap()

			expect(getBookings).toHaveBeenCalledTimes(2)
			expectBookingsOf(mockedToday, [bookingOnMorning, bookingOnLunch])
		})

		it("rejects validation errors and keeps the loaded bookings", async () => {
			vi.mocked(tryAddBooking).mockResolvedValue({
				valid: false,
				errors: validationErrors,
			})
			await load({ bookings: bookingsOnMockedToday }).unwrap()

			await expect(dispatchAddBooking(bookingOnLunch).unwrap()).rejects.toEqual(
				validationErrors
			)
			expect(getBookings).toHaveBeenCalledOnce()
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})

		it("reloads the day when the server reports a conflict", async () => {
			vi.mocked(tryAddBooking).mockResolvedValue({
				valid: false,
				errors: ["A booking with this id already exists"],
				isServerError: true,
			})
			await load({ bookings: bookingsOnMockedToday }).unwrap()
			vi.mocked(getBookings).mockResolvedValueOnce([bookingOnLunch])

			await expect(
				dispatchAddBooking(bookingOnEvening).unwrap()
			).rejects.toEqual(["A booking with this id already exists"])

			expect(getBookings).toHaveBeenCalledTimes(2)
			expect(getBookings).toHaveBeenLastCalledWith(mockedToday)
			expectBookingsOf(mockedToday, [bookingOnLunch])
		})

		it("reloads the stored day and the requested day when a conflict moves days", async () => {
			const bookingOnOtherDay = makeBookingOnDate(
				bookingOnMorning,
				mockedTomorrow
			)
			vi.mocked(tryAddBooking).mockResolvedValue({
				valid: false,
				errors: ["A booking with this id already exists"],
				isServerError: true,
			})
			await load({
				bookings: [bookingOnMorning],
				setDay: true,
			}).unwrap()
			await load({ bookings: [], date: mockedTomorrow }).unwrap()
			const freshTomorrow = makeBookingOnDate(bookingOnLunch, mockedTomorrow)
			vi.mocked(getBookings)
				.mockResolvedValueOnce([])
				.mockResolvedValueOnce([freshTomorrow])

			await expect(
				dispatchAddBooking(bookingOnOtherDay).unwrap()
			).rejects.toEqual(["A booking with this id already exists"])

			expect(getBookings).toHaveBeenNthCalledWith(3, mockedToday)
			expect(getBookings).toHaveBeenNthCalledWith(4, mockedTomorrow)
			expectBookingsOf(mockedToday, [])
			expectBookingsOf(mockedTomorrow, [freshTomorrow])
			expectActiveDate(mockedToday)
		})

		it("keeps the conflict error when reloading the day fails", async () => {
			vi.mocked(tryAddBooking).mockResolvedValue({
				valid: false,
				errors: ["A booking with this id already exists"],
				isServerError: true,
			})
			await load({ bookings: bookingsOnMockedToday }).unwrap()
			vi.mocked(getBookings).mockRejectedValueOnce(new Error("offline"))

			await expect(dispatchAddBooking(bookingOnLunch).unwrap()).rejects.toEqual(
				["A booking with this id already exists"]
			)
			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual(
				loadError("offline")
			)
		})

		it("rejects when adding a booking fails", async () => {
			vi.mocked(tryAddBooking).mockRejectedValueOnce(new Error("offline"))
			await load({ bookings: bookingsOnMockedToday }).unwrap()

			await expect(dispatchAddBooking(bookingOnLunch).unwrap()).rejects.toBe(
				"Failed to add booking: offline"
			)
			expect(getBookings).toHaveBeenCalledOnce()
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})
	})

	describe("updateBooking", () => {
		it("updates a booking on the active day", async () => {
			const updatedLunch = {
				...bookingOnLunch,
				timeRange: bookingOnEvening.timeRange,
				title: bookingOnEvening.title,
			}
			vi.mocked(tryUpdateBooking).mockResolvedValue({ valid: true })
			await load({
				bookings: [bookingOnMorning, bookingOnLunch],
				setDay: true,
			}).unwrap()

			await dispatchUpdateBooking(updatedLunch).unwrap()

			expect(tryUpdateBooking).toHaveBeenCalledExactlyOnceWith({
				booking: updatedLunch,
				otherBookings: [bookingOnMorning],
				today: mockedToday,
				currentTime: mockedCurrentTime,
			})
			expectBookingsOf(mockedToday, [bookingOnMorning, updatedLunch])
		})

		it("moves a booking to another day and keeps the active day", async () => {
			const bookingOnMorningMoved = makeBookingOnDate(
				bookingOnMorning,
				mockedTomorrow
			)
			const bookingOnLunchMoved = makeBookingOnDate(
				bookingOnLunch,
				mockedTomorrow
			)
			vi.mocked(tryUpdateBooking).mockResolvedValue({ valid: true })
			await load({
				bookings: [bookingOnMorning, bookingOnLunch],
				setDay: true,
			}).unwrap()
			vi.mocked(getBookings).mockResolvedValueOnce([bookingOnLunchMoved])

			await dispatchUpdateBooking(bookingOnMorningMoved).unwrap()

			expect(getBookings).toHaveBeenLastCalledWith(mockedTomorrow)
			expect(tryUpdateBooking).toHaveBeenCalledExactlyOnceWith({
				booking: bookingOnMorningMoved,
				otherBookings: [bookingOnLunchMoved],
				today: mockedToday,
				currentTime: mockedCurrentTime,
			})
			expectActiveDate(mockedToday)
			expectBookingsOf(mockedToday, [bookingOnLunch])
			expectBookingsOf(mockedTomorrow, [
				bookingOnMorningMoved,
				bookingOnLunchMoved,
			])
		})

		it("updates a booking on another day", async () => {
			vi.mocked(tryUpdateBooking).mockResolvedValue({ valid: true })
			await load({
				bookings: bookingsOnMockedToday,
				setDay: true,
			}).unwrap()
			const bookingOnOtherDay = makeBookingOnDate(
				bookingOnEvening,
				mockedTomorrow
			)
			await load({
				bookings: [bookingOnOtherDay],
				date: mockedTomorrow,
			}).unwrap()

			const updatedBookingOnOtherDay = {
				...bookingOnOtherDay,
				title: "Updated evening",
				timeRange: { start: "18:00", end: "19:00" },
			} satisfies BookingInfo
			await dispatchUpdateBooking(updatedBookingOnOtherDay).unwrap()

			expect(tryUpdateBooking).toHaveBeenCalledExactlyOnceWith({
				booking: updatedBookingOnOtherDay,
				otherBookings: [],
				today: mockedToday,
				currentTime: mockedCurrentTime,
			})
			expectActiveDate(mockedToday)
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
			expectBookingsOf(mockedTomorrow, [updatedBookingOnOtherDay])
		})

		it("rejects without validating when the day cannot be loaded", async () => {
			vi.mocked(getBookings).mockRejectedValueOnce(new Error("offline"))

			await expect(
				dispatchUpdateBooking(bookingOnMorning).unwrap()
			).rejects.toBe("Bookings not found: offline")
			expect(tryUpdateBooking).not.toHaveBeenCalled()
			expect(selectBookingsByDay(store.getState(), mockedToday)).toEqual(
				loadError("offline")
			)
		})

		it("rejects validation errors and keeps the loaded bookings", async () => {
			vi.mocked(tryUpdateBooking).mockResolvedValue({
				valid: false,
				errors: validationErrors,
			})
			await load({ bookings: bookingsOnMockedToday }).unwrap()

			await expect(
				dispatchUpdateBooking(bookingOnMorning).unwrap()
			).rejects.toEqual(validationErrors)
			expect(getBookings).toHaveBeenCalledOnce()
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})

		it("reloads the day when the server cannot find the booking", async () => {
			vi.mocked(tryUpdateBooking).mockResolvedValue({
				valid: false,
				errors: ["Booking was not found"],
				isServerError: true,
			})
			await load({
				bookings: [bookingOnMorning, bookingOnLunch],
			}).unwrap()
			vi.mocked(getBookings).mockResolvedValueOnce([bookingOnLunch])

			await expect(
				dispatchUpdateBooking(bookingOnMorning).unwrap()
			).rejects.toEqual(["Booking was not found"])

			expect(getBookings).toHaveBeenCalledTimes(2)
			expectBookingsOf(mockedToday, [bookingOnLunch])
		})

		it("reloads both days when a moved booking is missing on the server", async () => {
			const bookingOnOtherDay = makeBookingOnDate(
				bookingOnMorning,
				mockedTomorrow
			)
			vi.mocked(tryUpdateBooking).mockResolvedValue({
				valid: false,
				errors: ["Booking was not found"],
				isServerError: true,
			})
			await load({
				bookings: [bookingOnMorning, bookingOnLunch],
				setDay: true,
			}).unwrap()
			await load({ bookings: [], date: mockedTomorrow }).unwrap()
			const freshTomorrow = makeBookingOnDate(bookingOnEvening, mockedTomorrow)
			vi.mocked(getBookings)
				.mockResolvedValueOnce([bookingOnLunch])
				.mockResolvedValueOnce([freshTomorrow])

			await expect(
				dispatchUpdateBooking(bookingOnOtherDay).unwrap()
			).rejects.toEqual(["Booking was not found"])

			expect(getBookings).toHaveBeenNthCalledWith(3, mockedToday)
			expect(getBookings).toHaveBeenNthCalledWith(4, mockedTomorrow)
			expectActiveDate(mockedToday)
			expectBookingsOf(mockedToday, [bookingOnLunch])
			expectBookingsOf(mockedTomorrow, [freshTomorrow])
		})

		it("rejects when updating a booking fails", async () => {
			vi.mocked(tryUpdateBooking).mockRejectedValueOnce(new Error("offline"))
			await load({ bookings: bookingsOnMockedToday }).unwrap()

			await expect(
				dispatchUpdateBooking(bookingOnMorning).unwrap()
			).rejects.toBe("Failed to update booking: offline")
			expect(getBookings).toHaveBeenCalledOnce()
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})
	})

	describe("deleteBooking", () => {
		it("removes a booking from the active day", async () => {
			vi.mocked(tryDeleteBooking).mockResolvedValue({ valid: true })
			await load({
				bookings: [bookingOnMorning, bookingOnLunch],
				setDay: true,
			}).unwrap()

			await dispatchDeleteBooking(bookingOnMorning.id).unwrap()

			expect(tryDeleteBooking).toHaveBeenCalledExactlyOnceWith(
				bookingOnMorning.id
			)
			expectBookingsOf(mockedToday, [bookingOnLunch])
		})

		it("removes a booking from another day", async () => {
			vi.mocked(tryDeleteBooking).mockResolvedValue({ valid: true })
			await load({
				bookings: bookingsOnMockedToday,
				setDay: true,
			}).unwrap()
			const bookingOnOtherDay = makeBookingOnDate(
				bookingOnEvening,
				mockedTomorrow
			)
			await load({
				bookings: [bookingOnOtherDay],
				date: mockedTomorrow,
			}).unwrap()

			await dispatchDeleteBooking(bookingOnOtherDay.id).unwrap()

			expect(tryDeleteBooking).toHaveBeenCalledExactlyOnceWith(
				bookingOnOtherDay.id
			)
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
			expectBookingsOf(mockedTomorrow, [])
		})

		it("does not remove a booking before a day is loaded", async () => {
			vi.mocked(tryDeleteBooking).mockResolvedValue({ valid: true })

			await dispatchDeleteBooking(bookingOnMorning.id).unwrap()

			expectState({
				activeDate: mockedToday,
				bookingsByDate: {},
				isMutationPending: false,
			})
		})

		it("rejects validation errors and keeps the loaded bookings", async () => {
			vi.mocked(tryDeleteBooking).mockResolvedValue({
				valid: false,
				errors: ["Booking was not found"],
			})
			await load({ bookings: bookingsOnMockedToday }).unwrap()

			await expect(
				dispatchDeleteBooking(bookingOnMorning.id).unwrap()
			).rejects.toEqual(["Booking was not found"])
			expect(getBookings).toHaveBeenCalledOnce()
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})

		it("reloads the day when the server cannot find the booking", async () => {
			vi.mocked(tryDeleteBooking).mockResolvedValue({
				valid: false,
				errors: ["Booking was not found"],
				isServerError: true,
			})
			await load({
				bookings: [bookingOnMorning, bookingOnLunch],
			}).unwrap()
			vi.mocked(getBookings).mockResolvedValueOnce([bookingOnLunch])

			await expect(
				dispatchDeleteBooking(bookingOnMorning.id).unwrap()
			).rejects.toEqual(["Booking was not found"])

			expect(getBookings).toHaveBeenCalledTimes(2)
			expect(getBookings).toHaveBeenLastCalledWith(mockedToday)
			expectBookingsOf(mockedToday, [bookingOnLunch])
		})

		it("reloads another day when that booking is missing on the server", async () => {
			vi.mocked(tryDeleteBooking).mockResolvedValue({
				valid: false,
				errors: ["Booking was not found"],
				isServerError: true,
			})
			await load({
				bookings: bookingsOnMockedToday,
				setDay: true,
			}).unwrap()
			const bookingOnOtherDay = makeBookingOnDate(
				bookingOnEvening,
				mockedTomorrow
			)
			await load({
				bookings: [bookingOnOtherDay],
				date: mockedTomorrow,
			}).unwrap()
			vi.mocked(getBookings).mockResolvedValueOnce([])

			await expect(
				dispatchDeleteBooking(bookingOnOtherDay.id).unwrap()
			).rejects.toEqual(["Booking was not found"])

			expect(getBookings).toHaveBeenLastCalledWith(mockedTomorrow)
			expectActiveDate(mockedToday)
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
			expectBookingsOf(mockedTomorrow, [])
		})

		it("rejects when deleting a booking fails", async () => {
			vi.mocked(tryDeleteBooking).mockRejectedValueOnce(new Error("offline"))
			await load({ bookings: bookingsOnMockedToday }).unwrap()

			await expect(
				dispatchDeleteBooking(bookingOnMorning.id).unwrap()
			).rejects.toBe("Failed to delete booking: offline")
			expect(getBookings).toHaveBeenCalledOnce()
			expectBookingsOf(mockedToday, bookingsOnMockedToday)
		})
	})

	describe("mutation pending", () => {
		it("blocks concurrent mutations while one is in flight", async () => {
			const { promise, resolve } = createDeferred<{ valid: true }>()
			vi.mocked(tryAddBooking).mockReturnValueOnce(promise)
			await load({ bookings: bookingsOnMockedToday }).unwrap()

			const pendingAdd = dispatchAddBooking(bookingOnLunch)

			expect(store.getState().bookings.isMutationPending).toBe(true)

			const blockedUpdate = dispatchUpdateBooking(bookingOnMorning)
			const blockedDelete = dispatchDeleteBooking(bookingOnMorning.id)
			const blockedAdd = dispatchAddBooking(bookingOnEvening)

			await expect(blockedUpdate.unwrap()).rejects.toMatchObject({
				name: "ConditionError",
			})
			await expect(blockedDelete.unwrap()).rejects.toMatchObject({
				name: "ConditionError",
			})
			await expect(blockedAdd.unwrap()).rejects.toMatchObject({
				name: "ConditionError",
			})
			expect(tryUpdateBooking).not.toHaveBeenCalled()
			expect(tryDeleteBooking).not.toHaveBeenCalled()
			expect(tryAddBooking).toHaveBeenCalledTimes(1)

			resolve({ valid: true })
			await pendingAdd.unwrap()

			expect(store.getState().bookings.isMutationPending).toBe(false)
			expectBookingsOf(mockedToday, [bookingOnMorning, bookingOnLunch])
		})

		it("clears the pending flag when a mutation is rejected", async () => {
			const { promise, resolve } = createDeferred<{
				valid: false
				errors: Array<string>
			}>()
			vi.mocked(tryAddBooking).mockReturnValueOnce(promise)
			await load({ bookings: bookingsOnMockedToday }).unwrap()

			const pendingAdd = dispatchAddBooking(bookingOnLunch)

			expect(store.getState().bookings.isMutationPending).toBe(true)

			resolve({ valid: false, errors: validationErrors })
			await expect(pendingAdd.unwrap()).rejects.toEqual(validationErrors)

			expect(store.getState().bookings.isMutationPending).toBe(false)
		})
	})

	describe("selectors", () => {
		it("falls back before data is loaded and reads by day after", async () => {
			expectActiveDate(mockedToday)
			expect(selectBookingsByDay(store.getState(), mockedToday)).toBeNull()
			expect(
				selectBookingById(store.getState(), bookingOnMorning.id, mockedToday)
			).toBeNull()

			const bookingOnOtherDay = makeBookingOnDate(
				bookingOnLunch,
				mockedTomorrow
			)
			await load({
				bookings: [bookingOnOtherDay],
				date: mockedTomorrow,
				setDay: true,
			}).unwrap()

			expectActiveDate(mockedTomorrow)
			expectBookingsOf(mockedTomorrow, [bookingOnOtherDay])
			expect(selectBookingsByDay(store.getState(), mockedToday)).toBeNull()
			expect(
				selectBookingById(
					store.getState(),
					bookingOnOtherDay.id,
					mockedTomorrow
				)
			).toEqual(bookingOnOtherDay)
			expect(
				selectBookingById(store.getState(), "missing", mockedTomorrow)
			).toBeNull()
		})

		it("finds a booking across days when no date is given", async () => {
			const bookingOnOtherDay = makeBookingOnDate(
				bookingOnLunch,
				mockedTomorrow
			)
			await load({ bookings: bookingsOnMockedToday, setDay: true }).unwrap()
			await load({
				bookings: [bookingOnOtherDay],
				date: mockedTomorrow,
			}).unwrap()

			expect(selectBookingById(store.getState(), bookingOnMorning.id)).toEqual(
				bookingOnMorning
			)
			expect(selectBookingById(store.getState(), bookingOnOtherDay.id)).toEqual(
				bookingOnOtherDay
			)
			expect(selectBookingById(store.getState(), "missing")).toBeNull()
		})

		it("does not read bookings while a day is loading or in error", async () => {
			const { promise, resolve } = createDeferred<Array<BookingInfo>>()
			const request = load({ promise, setDay: true })

			expect(
				selectBookingById(store.getState(), bookingOnMorning.id, mockedToday)
			).toBeNull()
			expect(
				selectBookingById(store.getState(), bookingOnMorning.id)
			).toBeNull()

			resolve(bookingsOnMockedToday)
			await request.unwrap()

			await expect(
				load({
					error: new Error("offline"),
					date: mockedTomorrow,
					setDay: true,
				}).unwrap()
			).rejects.toBe("Failed to load bookings: offline")

			expect(
				selectBookingById(store.getState(), bookingOnMorning.id, mockedTomorrow)
			).toBeNull()
			expect(selectBookingById(store.getState(), bookingOnMorning.id)).toEqual(
				bookingOnMorning
			)
		})
	})
})
