// @vitest-environment happy-dom
import { fireEvent, waitFor, within } from "@testing-library/react"

import { tryAddBooking, tryUpdateBooking } from "../../domain/bookings"
import { createDeferred } from "../../test/helpers"
import {
	bookingOnEvening,
	bookingOnMorning,
	bookingsOnMockedToday,
	makeBookingOnDate,
	mockedToday,
	mockedTomorrow,
} from "../../test/mocks"
import {
	type MockGetBookingsProps,
	mockGetBookings,
} from "../../test/storeHelpers"
import {
	fillAndSubmitForm,
	getBookingItem,
	renderWrapped,
} from "../../test/uiHelpers"
import type { BookingInfo } from "../../types/types"
import { titleTextAdd, titleTextUpdate } from "../BookingForm/BookingForm"
import { BOOKING_FORM_FIELDS } from "../BookingForm/useBookingForm"
import { bookingItemTestIdPrefix } from "../BookingItem/BookingItem"
import {
	PageBooking,
	bookingModalTestId,
	buttonTextAddBooking,
	errorModalTestId,
	errorText,
	loadingText,
} from "./PageBooking"

vi.mock("../../domain/bookings", async () => {
	const actual = await vi.importActual<typeof import("../../domain/bookings")>(
		"../../domain/bookings"
	)
	return {
		...actual,
		getBookings: vi.fn(() => Promise.resolve([])),
		tryAddBooking: vi.fn(() => Promise.resolve({ valid: true as const })),
		tryUpdateBooking: vi.fn(() => Promise.resolve({ valid: true as const })),
		tryDeleteBooking: vi.fn(() => Promise.resolve({ valid: true as const })),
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

async function renderAndWaitBookingsLoad(bookings = bookingsOnMockedToday) {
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

	describe("load", () => {
		it("loads new bookings when the date is changed", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad()
			const bookingOnOtherDate = makeBookingOnDate(
				bookingOnEvening,
				mockedTomorrow
			)
			mockGetBookings({
				bookings: [bookingOnOtherDate],
			})
			const dateInput = renderResult.getByDisplayValue(mockedToday)

			fireEvent.change(dateInput, { target: { value: mockedTomorrow } })

			await renderResult.findByText(bookingOnOtherDate.title ?? "")
			expect(renderResult.container).toMatchSnapshot()
		})
	})

	describe("add", () => {
		it("opens the add booking modal when the add booking button is clicked", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad()
			const addBookingButton = renderResult.getByRole("button", {
				name: buttonTextAddBooking,
			})
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement

			fireEvent.click(addBookingButton)

			expect(modal.open).toBe(true)
			expect(
				within(modal).getByRole("heading", { name: titleTextAdd })
			).toBeInTheDocument()
		})

		it("closes the modal and updates the list when a booking is added", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad()
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement
			const list = renderResult.getByRole("list")

			fireEvent.click(
				renderResult.getByRole("button", { name: buttonTextAddBooking })
			)
			fillAndSubmitForm(modal, {
				[BOOKING_FORM_FIELDS.TITLE]: bookingOnEvening.title,
				[BOOKING_FORM_FIELDS.START]: bookingOnEvening.timeRange.start,
				[BOOKING_FORM_FIELDS.END]: bookingOnEvening.timeRange.end,
			})

			await waitFor(() => {
				expect(modal.open).toBe(false)
			})
			expect(
				within(list).getByRole("heading", { name: bookingOnMorning.title })
			).toBeInTheDocument()
		})

		it("shows an error message when the booking add fails", async () => {
			vi.mocked(tryAddBooking).mockRejectedValueOnce(new Error("offline"))
			const { renderResult } = await renderAndWaitBookingsLoad()
			const addBookingButton = renderResult.getByRole("button", {
				name: buttonTextAddBooking,
			})
			const bookingModal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement
			const errorModal = renderResult.getByTestId(
				errorModalTestId
			) as HTMLDialogElement

			fireEvent.click(addBookingButton)
			fillAndSubmitForm(bookingModal, {
				[BOOKING_FORM_FIELDS.START]: bookingOnEvening.timeRange.start,
				[BOOKING_FORM_FIELDS.END]: bookingOnEvening.timeRange.end,
			})

			await within(errorModal).findByText("Failed to add booking")
			expect(errorModal.open).toBe(true)
		})
	})

	describe("edit", () => {
		it("opens the update booking modal when the edit booking button is clicked", async () => {
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement
			const { editButton } = getBookingItem({
				renderResult,
				booking: bookings[0],
			})

			fireEvent.click(editButton)

			expect(modal.open).toBe(true)
			expect(
				within(modal).getByRole("heading", { name: titleTextUpdate })
			).toBeInTheDocument()
		})

		it("closes the modal and updates the list when a booking is edited", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad()
			const updatedTitle = "Updated morning"
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement
			const list = renderResult.getByRole("list")
			const { editButton } = getBookingItem({
				renderResult,
				booking: bookingOnMorning,
			})

			fireEvent.click(editButton)
			fillAndSubmitForm(modal, {
				[BOOKING_FORM_FIELDS.TITLE]: updatedTitle,
			})

			await waitFor(() => {
				expect(modal.open).toBe(false)
			})
			expect(
				within(list).queryByRole("heading", {
					name: bookingOnMorning.title,
				})
			).toBeNull()
		})

		it("shows an error message when the booking update fails", async () => {
			vi.mocked(tryUpdateBooking).mockRejectedValueOnce(new Error("offline"))
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const modal = renderResult.getByTestId(
				errorModalTestId
			) as HTMLDialogElement
			const { editButton } = getBookingItem({
				renderResult,
				booking: bookings[0],
			})

			fireEvent.click(editButton)
			fireEvent.click(
				renderResult.getByRole("button", { name: titleTextUpdate })
			)

			await within(modal).findByText("Failed to update booking")
			expect(modal.open).toBe(true)
		})
	})

	describe("delete", () => {
		it("deletes a booking when the delete button is clicked", async () => {
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const bookingToDelete = bookings[0]
			const { deleteButton } = getBookingItem({
				renderResult,
				booking: bookingToDelete,
			})

			fireEvent.click(deleteButton)

			await waitFor(() => {
				expect(
					renderResult.queryByTestId(
						`${bookingItemTestIdPrefix}${bookingToDelete.id}`
					)
				).toBeNull()
			})
		})
	})
})
