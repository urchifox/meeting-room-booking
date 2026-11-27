// @vitest-environment happy-dom
import { fireEvent, waitFor, within } from "@testing-library/react"

import { tryAddBooking, tryUpdateBooking } from "../../domain/bookings"
import { createDeferred } from "../../test/helpers"
import {
	bookingOnEvening,
	bookingOnMorning,
	bookingsOnDefaultDay,
	makeBookingOnDate,
	otherDate,
} from "../../test/mocks"
import {
	type MockGetBookingsProps,
	mockGetBookings,
} from "../../test/storeHelpers"
import { getBookingItem, renderWrapped } from "../../test/uiHelpers"
import type { BookingInfo, HourMinute, YearMonthDay } from "../../types/types"
import {
	buttonAddText,
	titleAddText,
	titleUpdateText,
} from "../BookingForm/BookingForm"
import { PageBooking, errorText, loadingText } from "./PageBooking"

const { today, currentTime } = vi.hoisted(() => {
	return {
		today: "2026-11-19" as YearMonthDay,
		currentTime: "09:00" as HourMinute,
	}
})

vi.mock("../../domain/bookings", async () => {
	const actual = await vi.importActual<typeof import("../../domain/bookings")>(
		"../../domain/bookings"
	)
	return {
		...actual,
		getBookings: vi.fn(),
		tryAddBooking: vi.fn(),
		tryUpdateBooking: vi.fn(),
	}
})

vi.mock("../../domain/date", async () => {
	const actual =
		await vi.importActual<typeof import("../../domain/date")>(
			"../../domain/date"
		)
	return {
		...actual,
		getToday: vi.fn(() => today),
		getCurrentTime: vi.fn(() => currentTime),
	}
})

function renderPageBooking(props: MockGetBookingsProps) {
	mockGetBookings(props)
	const renderResult = renderWrapped({
		ui: <PageBooking />,
		withStore: true,
		isStrictMode: true,
	})

	return { renderResult }
}

async function renderAndWaitBookingsLoad(bookings = bookingsOnDefaultDay) {
	const result = renderPageBooking({
		bookings,
	})
	await result.renderResult.findByText(bookings[0].title)

	return { ...result, bookings }
}

describe("PageBooking", () => {
	describe("rendering", () => {
		it("renders correctly when loading", () => {
			const deferred = createDeferred<Array<BookingInfo>>()
			const { renderResult } = renderPageBooking({ promise: deferred.promise })

			renderResult.getByText(loadingText)
			expect(renderResult.container).toMatchSnapshot()
		})

		it("renders correctly when bookings are loaded", async () => {
			const deferred = createDeferred<Array<BookingInfo>>()
			const { renderResult } = renderPageBooking({ promise: deferred.promise })

			deferred.resolve([bookingOnMorning])

			await renderResult.findByText(bookingOnMorning.title)
			expect(renderResult.container).toMatchSnapshot()
		})

		it("renders correctly when error", async () => {
			const deferred = createDeferred<Array<BookingInfo>>()
			const { renderResult } = renderPageBooking({ promise: deferred.promise })

			deferred.reject(new Error("offline"))

			await renderResult.findByText(errorText)
			expect(renderResult.container).toMatchSnapshot()
		})
	})

	describe("interaction", () => {
		it("loads new bookings when the date is changed", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad()
			const bookingOnOtherDate = makeBookingOnDate(bookingOnEvening, otherDate)
			mockGetBookings({
				bookings: [bookingOnOtherDate],
			})
			const dateInput = renderResult.getByDisplayValue(today)

			fireEvent.change(dateInput, { target: { value: otherDate } })

			await renderResult.findByText(bookingOnOtherDate.title ?? "")
			expect(renderResult.container).toMatchSnapshot()
		})

		it("opens the add booking modal when the add booking button is clicked", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad()
			const addBookingButton = renderResult.getByRole("button", {
				name: "Add Booking",
			})
			const modal = renderResult.getByTestId(
				"booking-modal"
			) as HTMLDialogElement

			fireEvent.click(addBookingButton)

			expect(modal.open).toBe(true)
			expect(
				within(modal).getByRole("heading", { name: titleAddText })
			).toBeInTheDocument()
		})

		it("opens the update booking modal when the edit booking button is clicked", async () => {
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const modal = renderResult.getByTestId(
				"booking-modal"
			) as HTMLDialogElement
			const { editButton } = getBookingItem({
				renderResult,
				booking: bookings[0],
			})

			fireEvent.click(editButton)

			expect(modal.open).toBe(true)
			expect(
				within(modal).getByRole("heading", { name: titleUpdateText })
			).toBeInTheDocument()
		})

		it("deletes a booking when the delete button is clicked", async () => {
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const bookingToDelete = bookings[0]
			const { deleteButton } = getBookingItem({
				renderResult,
				booking: bookingToDelete,
			})

			fireEvent.click(deleteButton)

			await waitFor(() => {
				expect(renderResult.queryByTestId(bookingToDelete.id)).toBeNull()
			})
		})

		it("shows an error message when the booking add fails", async () => {
			vi.mocked(tryAddBooking).mockRejectedValueOnce(new Error("offline"))
			const { renderResult } = await renderAndWaitBookingsLoad()
			const addBookingButton = renderResult.getByRole("button", {
				name: "Add Booking",
			})
			const bookingModal = renderResult.getByTestId(
				"booking-modal"
			) as HTMLDialogElement
			const errorModal = renderResult.getByTestId(
				"error-modal"
			) as HTMLDialogElement

			fireEvent.click(addBookingButton)
			fireEvent.click(
				within(bookingModal).getByRole("button", { name: buttonAddText })
			)

			await within(errorModal).findByText("Failed to add booking")
			expect(errorModal.open).toBe(true)
		})

		it("shows an error message when the booking update fails", async () => {
			vi.mocked(tryUpdateBooking).mockRejectedValueOnce(new Error("offline"))
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const modal = renderResult.getByTestId("error-modal") as HTMLDialogElement
			const { editButton } = getBookingItem({
				renderResult,
				booking: bookings[0],
			})

			fireEvent.click(editButton)
			fireEvent.click(
				renderResult.getByRole("button", { name: titleUpdateText })
			)

			await within(modal).findByText("Failed to update booking")
			expect(modal.open).toBe(true)
		})
	})
})
