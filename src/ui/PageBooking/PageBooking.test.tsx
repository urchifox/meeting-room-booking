// @vitest-environment happy-dom
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react"

import {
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
	mockedToday,
	mockedTomorrow,
} from "../../test/mocks"
import {
	type MockGetBookingsProps,
	mockGetBookings,
} from "../../test/storeHelpers"
import {
	clickDeleteBookingButton,
	clickEditBookingButton,
	closeModalByButton,
	expectBookingFormValues,
	fillForm,
	getBookingFormInput,
	renderWrapped,
} from "../../test/uiHelpers"
import type { BookingInfo } from "../../types/types"
import { buttonTextUpdate } from "../BookingForm/constants"
import { BOOKING_FORM_FIELDS } from "../BookingForm/helpers"
import { bookingItemTestIdPrefix } from "../BookingItem/constants"
import {
	activeDateLabelText,
	bookingModalTestId,
	buttonTextAddBooking,
	buttonTextCancelDelete,
	buttonTextConfirmDelete,
	buttonTextRetry,
	deleteConfirmModalTestId,
	errorModalTestId,
	errorText,
	loadingText,
	modalTitleTextAdd,
	modalTitleTextDelete,
	modalTitleTextUpdate,
	noBookingsText,
} from "./constants"
import { PageBooking } from "./PageBooking"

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
	await screen.findByText(bookings[0].title ?? "")

	return { ...result, bookings }
}

function clickAddBookingButton() {
	fireEvent.click(screen.getByRole("button", { name: buttonTextAddBooking }))
}

function getDeleteConfirmModal() {
	return screen.getByTestId<HTMLDialogElement>(deleteConfirmModalTestId)
}

function confirmDelete() {
	const modal = getDeleteConfirmModal()
	fireEvent.click(
		within(modal).getByRole("button", { name: buttonTextConfirmDelete })
	)
}

function expectModalOpenWithHeading(modal: HTMLDialogElement, heading: string) {
	expect(modal.open).toBe(true)
	expect(
		within(modal).getByRole("heading", { name: heading })
	).toBeInTheDocument()
}

async function waitForModalToClose(modal: HTMLDialogElement) {
	await waitFor(() => {
		expect(modal.open).toBe(false)
	})
}

async function expectBookingFormError(
	bookingModal: HTMLDialogElement,
	errors: Array<string>
) {
	const alert = await within(bookingModal).findByRole("alert")

	expect(bookingModal.open).toBe(true)
	expect(screen.getByTestId<HTMLDialogElement>(errorModalTestId).open).toBe(
		false
	)
	for (const error of errors) {
		expect(alert).toHaveTextContent(error)
	}
}

async function expectErrorModalOpen(errors: string | Array<string>) {
	const errorModal = screen.getByTestId<HTMLDialogElement>(errorModalTestId)
	const messages = Array.isArray(errors) ? errors : [errors]

	await waitFor(() => {
		expect(errorModal.open).toBe(true)
		expect(errorModal).toHaveFocus()
		const errorParagraph = within(errorModal).getByRole("paragraph")
		for (const error of messages) {
			expect(errorParagraph).toHaveTextContent(error)
		}
	})
}

describe("PageBooking", () => {
	describe("rendering", () => {
		it("renders correctly when loading", () => {
			const { renderResult } = renderPageBooking({
				promise: new Promise(() => {}),
			})

			screen.getByText(loadingText)
			expect(renderResult.container).toMatchSnapshot()
		})

		it("renders correctly when bookings are loaded", async () => {
			const { promise, resolve } = createDeferred<Array<BookingInfo>>()
			const { renderResult } = renderPageBooking({ promise })

			resolve([bookingOnMorning])

			await screen.findByText(bookingOnMorning.title ?? "")
			expect(renderResult.container).toMatchSnapshot()
		})

		it("renders correctly when there are no bookings", async () => {
			const { renderResult } = renderPageBooking({
				bookings: [],
			})

			await screen.findByText(noBookingsText)
			expect(renderResult.container).toMatchSnapshot()
		})

		it("renders correctly when error", async () => {
			const { renderResult } = renderPageBooking({
				error: new Error("offline"),
			})

			await screen.findByText(errorText)
			expect(screen.getByText("offline")).toBeInTheDocument()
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
			const dateInput = screen.getByLabelText(activeDateLabelText)

			fireEvent.change(dateInput, { target: { value: mockedTomorrow } })

			await screen.findByText(bookingOnOtherDate.title ?? "")
			expect(renderResult.container).toMatchSnapshot()
		})

		it("does not announce bookings shown by changing the date", async () => {
			await renderAndWaitBookingsLoad([bookingOnMorning])
			mockGetBookings({ bookings: [] })

			fireEvent.change(screen.getByLabelText(activeDateLabelText), {
				target: { value: mockedTomorrow },
			})

			await screen.findByText(noBookingsText)
			expect(screen.getByRole("status")).toBeEmptyDOMElement()

			fireEvent.change(screen.getByLabelText(activeDateLabelText), {
				target: { value: mockedToday },
			})

			await screen.findByText(bookingOnMorning.title ?? "")
			expect(screen.getByRole("status")).toBeEmptyDOMElement()
		})

		it("reloads bookings when the retry button is clicked after a load error", async () => {
			renderPageBooking({
				error: new Error("offline"),
			})

			await screen.findByText(errorText)
			mockGetBookings({
				bookings: bookingsOnMockedToday,
			})

			fireEvent.click(screen.getByRole("button", { name: buttonTextRetry }))

			expect(
				await screen.findByText(bookingsOnMockedToday[0].title ?? "")
			).toBeInTheDocument()
		})

		it("keeps the retry button when the date input is cleared after a load error", async () => {
			renderPageBooking({
				error: new Error("offline"),
			})

			await screen.findByRole("button", { name: buttonTextRetry })

			fireEvent.change(screen.getByLabelText(activeDateLabelText), {
				target: { value: "" },
			})

			await screen.findByRole("button", { name: buttonTextRetry })
			expect(screen.getByLabelText(activeDateLabelText)).toHaveValue(
				mockedToday
			)
		})

		it("shows the retry button again when the retried load fails", async () => {
			const { promise, reject } = createDeferred<Array<BookingInfo>>()
			renderPageBooking({
				error: new Error("offline"),
			})

			await screen.findByRole("button", { name: buttonTextRetry })
			mockGetBookings({ promise })

			fireEvent.click(screen.getByRole("button", { name: buttonTextRetry }))

			await screen.findByText(loadingText)
			expect(screen.queryByRole("button", { name: buttonTextRetry })).toBeNull()

			await act(async () => {
				reject(new Error("still offline"))
				await promise.catch(() => undefined)
			})

			await screen.findByRole("button", { name: buttonTextRetry })
			expect(screen.getByText(errorText)).toBeInTheDocument()
			expect(screen.getByText("still offline")).toBeInTheDocument()
		})
	})

	describe("add", () => {
		it("opens the add booking modal when the add booking button is clicked", async () => {
			await renderAndWaitBookingsLoad()
			const modal = screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			clickAddBookingButton()

			expectModalOpenWithHeading(modal, modalTitleTextAdd)
			expect(modal).toHaveFocus()
		})

		it("shows default values when add is opened after an edit is closed", async () => {
			const booking = bookingOnMorning
			const { renderResult } = await renderAndWaitBookingsLoad()
			const modal = screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			clickEditBookingButton(renderResult, booking)
			fillForm({
				container: modal,
				values: {
					[BOOKING_FORM_FIELDS.TITLE]: bookingOnEvening.title,
					[BOOKING_FORM_FIELDS.DATE]: mockedToday,
					[BOOKING_FORM_FIELDS.START]: bookingOnEvening.timeRange.start,
					[BOOKING_FORM_FIELDS.END]: bookingOnEvening.timeRange.end,
				},
			})
			closeModalByButton(modal)
			await waitForModalToClose(modal)

			clickAddBookingButton()

			expectModalOpenWithHeading(modal, modalTitleTextAdd)
			expectBookingFormValues(modal)
		})

		it("closes the modal and updates the list when a booking is added", async () => {
			await renderAndWaitBookingsLoad()
			const modal = screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			const list = screen.getByRole("list")

			clickAddBookingButton()
			fillForm({
				container: modal,
				submit: true,
				values: {
					[BOOKING_FORM_FIELDS.TITLE]: bookingOnEvening.title,
					[BOOKING_FORM_FIELDS.START]: bookingOnEvening.timeRange.start,
					[BOOKING_FORM_FIELDS.END]: bookingOnEvening.timeRange.end,
				},
			})

			await waitForModalToClose(modal)
			expect(
				within(list).getByText(bookingOnEvening.title ?? "")
			).toBeInTheDocument()
		})

		it("announces when the booking is added", async () => {
			renderPageBooking({ bookings: [] })
			await screen.findByText(noBookingsText)
			expect(screen.getByRole("status")).toBeEmptyDOMElement()
			const modal = screen.getByTestId<HTMLDialogElement>(bookingModalTestId)

			clickAddBookingButton()
			fillForm({
				container: modal,
				submit: true,
				values: {
					[BOOKING_FORM_FIELDS.TITLE]: bookingOnMorning.title,
					[BOOKING_FORM_FIELDS.START]: bookingOnMorning.timeRange.start,
					[BOOKING_FORM_FIELDS.END]: bookingOnMorning.timeRange.end,
				},
			})

			await waitForModalToClose(modal)
			expect(screen.getByRole("status")).toHaveTextContent(
				"Booking added: Morning, 10:00 to 11:00."
			)
		})

		it("shows an error message when the booking add fails", async () => {
			const errors = ["Date is in the past", "Time is in the past"]
			vi.mocked(tryAddBooking).mockResolvedValueOnce({
				valid: false,
				errors,
			})
			await renderAndWaitBookingsLoad()
			const bookingModal =
				screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			clickAddBookingButton()
			fillForm({
				container: bookingModal,
				submit: true,
				values: {
					[BOOKING_FORM_FIELDS.START]: bookingOnEvening.timeRange.start,
					[BOOKING_FORM_FIELDS.END]: bookingOnEvening.timeRange.end,
				},
			})

			await expectBookingFormError(bookingModal, errors)
		})

		it("shows the thrown error when adding a booking fails", async () => {
			const message = "Failed to add booking: Unexpected status 500"
			vi.mocked(tryAddBooking).mockRejectedValueOnce(
				new Error("Unexpected status 500")
			)
			await renderAndWaitBookingsLoad()
			const bookingModal =
				screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			clickAddBookingButton()
			fillForm({
				container: bookingModal,
				submit: true,
				values: {
					[BOOKING_FORM_FIELDS.START]: bookingOnEvening.timeRange.start,
					[BOOKING_FORM_FIELDS.END]: bookingOnEvening.timeRange.end,
				},
			})

			await expectBookingFormError(bookingModal, [message])
		})

		it("keeps the typed values in the booking dialog when a save fails", async () => {
			const errors = ["Date is in the past", "Time is in the past"]
			const values = {
				[BOOKING_FORM_FIELDS.TITLE]: bookingOnEvening.title,
				[BOOKING_FORM_FIELDS.DATE]: mockedTomorrow,
				[BOOKING_FORM_FIELDS.START]: bookingOnEvening.timeRange.start,
				[BOOKING_FORM_FIELDS.END]: bookingOnEvening.timeRange.end,
			}
			vi.mocked(tryAddBooking).mockResolvedValueOnce({
				valid: false,
				errors,
			})
			await renderAndWaitBookingsLoad()
			const bookingModal =
				screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			clickAddBookingButton()
			fillForm({
				container: bookingModal,
				submit: true,
				values,
			})

			await expectBookingFormError(bookingModal, errors)
			expectModalOpenWithHeading(bookingModal, modalTitleTextAdd)
			for (const field of Object.values(BOOKING_FORM_FIELDS)) {
				expect(getBookingFormInput(bookingModal, field).value).toBe(
					values[field]
				)
			}
		})

		it("disables the add booking while a mutation is pending", async () => {
			const { promise, resolve } = createDeferred<{ valid: true }>()
			vi.mocked(tryDeleteBooking).mockReturnValueOnce(promise)
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const addButton = screen.getByRole("button", {
				name: buttonTextAddBooking,
			})

			clickDeleteBookingButton(renderResult, bookings[0])
			confirmDelete()

			await waitFor(() => {
				expect(addButton).toBeDisabled()
			})

			await act(async () => {
				resolve({ valid: true })
				await promise
			})

			await waitFor(() => {
				expect(addButton).toBeEnabled()
			})
		})
	})

	describe("edit", () => {
		it("opens the update booking modal when the edit booking button is clicked", async () => {
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const modal = screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			clickEditBookingButton(renderResult, bookings[0])

			expectModalOpenWithHeading(modal, modalTitleTextUpdate)
		})

		it("shows the booking values when edit is opened after an add is closed", async () => {
			const booking = bookingOnMorning
			const { renderResult } = await renderAndWaitBookingsLoad()
			const modal = screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			clickAddBookingButton()
			fillForm({
				container: modal,
				values: {
					[BOOKING_FORM_FIELDS.TITLE]: bookingOnEvening.title,
					[BOOKING_FORM_FIELDS.DATE]: mockedToday,
					[BOOKING_FORM_FIELDS.START]: bookingOnEvening.timeRange.start,
					[BOOKING_FORM_FIELDS.END]: bookingOnEvening.timeRange.end,
				},
			})
			closeModalByButton(modal)
			await waitForModalToClose(modal)

			clickEditBookingButton(renderResult, booking)

			expectModalOpenWithHeading(modal, modalTitleTextUpdate)
			expectBookingFormValues(modal, booking)
		})

		it("closes the modal and updates the list when a booking is edited", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad()
			const updatedTitle = "Updated morning"
			const modal = screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			const list = screen.getByRole("list")

			clickEditBookingButton(renderResult, bookingOnMorning)
			fillForm({
				container: modal,
				submit: true,
				values: {
					[BOOKING_FORM_FIELDS.TITLE]: updatedTitle,
				},
			})

			await waitForModalToClose(modal)
			expect(within(list).queryByText(bookingOnMorning.title ?? "")).toBeNull()
			expect(within(list).getByText(updatedTitle)).toBeInTheDocument()
		})

		it("removes the booking from the current list when it is edited to another date", async () => {
			const bookings: Array<BookingInfo> = [bookingOnMorning, bookingOnLunch]
			const { renderResult } = await renderAndWaitBookingsLoad(bookings)
			const modal = screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			const list = screen.getByRole("list")
			mockGetBookings({ bookings: [] })

			clickEditBookingButton(renderResult, bookingOnMorning)
			fillForm({
				container: modal,
				submit: true,
				values: {
					[BOOKING_FORM_FIELDS.DATE]: mockedTomorrow,
				},
			})

			await waitForModalToClose(modal)
			expect(within(list).queryByText(bookingOnMorning.title ?? "")).toBeNull()
			expect(
				within(list).getByText(bookingOnLunch.title ?? "")
			).toBeInTheDocument()
		})

		it("announces when a booking is updated", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad()
			const updatedTitle = "Updated morning"
			const modal = screen.getByTestId<HTMLDialogElement>(bookingModalTestId)

			clickEditBookingButton(renderResult, bookingOnMorning)
			fillForm({
				container: modal,
				submit: true,
				values: {
					[BOOKING_FORM_FIELDS.TITLE]: updatedTitle,
				},
			})

			await waitForModalToClose(modal)
			expect(screen.getByRole("status")).toHaveTextContent(
				"Booking updated: Updated morning, 10:00 to 11:00."
			)
		})

		it("shows an error message when the booking update fails", async () => {
			const errors = ["Date is in the past", "Time is in the past"]
			vi.mocked(tryUpdateBooking).mockResolvedValueOnce({
				valid: false,
				errors,
			})
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()

			const bookingModal =
				screen.getByTestId<HTMLDialogElement>(bookingModalTestId)
			clickEditBookingButton(renderResult, bookings[0])
			fireEvent.click(screen.getByRole("button", { name: buttonTextUpdate }))

			await expectBookingFormError(bookingModal, errors)
		})

		it("shows the thrown error when updating a booking fails", async () => {
			const message = "Failed to update booking: Unexpected status 500"
			vi.mocked(tryUpdateBooking).mockRejectedValueOnce(
				new Error("Unexpected status 500")
			)
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const bookingModal =
				screen.getByTestId<HTMLDialogElement>(bookingModalTestId)

			clickEditBookingButton(renderResult, bookings[0])
			fireEvent.click(screen.getByRole("button", { name: buttonTextUpdate }))

			await expectBookingFormError(bookingModal, [message])
		})
	})

	describe("delete", () => {
		it("asks for confirmation before deleting a booking", async () => {
			vi.mocked(tryDeleteBooking).mockClear()
			const untitledBooking = { ...bookingOnLunch, title: undefined }
			const { renderResult } = await renderAndWaitBookingsLoad([
				bookingOnMorning,
				untitledBooking,
			])

			clickDeleteBookingButton(renderResult, bookingOnMorning)

			const modal = getDeleteConfirmModal()
			expectModalOpenWithHeading(modal, modalTitleTextDelete)
			expect(modal).toHaveFocus()
			expect(
				within(modal).getByText(
					"Morning, 10:00 to 11:00 will be removed. This cannot be undone."
				)
			).toBeInTheDocument()
			expect(tryDeleteBooking).not.toHaveBeenCalled()
			expect(
				screen.getByTestId(`${bookingItemTestIdPrefix}${bookingOnMorning.id}`)
			).toBeInTheDocument()

			closeModalByButton(modal)

			await waitForModalToClose(modal)
			expect(tryDeleteBooking).not.toHaveBeenCalled()

			clickDeleteBookingButton(renderResult, untitledBooking)

			expect(
				within(getDeleteConfirmModal()).getByText(
					"No name, 13:00 to 14:00 will be removed. This cannot be undone."
				)
			).toBeInTheDocument()
		})

		it("keeps the booking when delete is cancelled", async () => {
			vi.mocked(tryDeleteBooking).mockClear()
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()

			clickDeleteBookingButton(renderResult, bookings[0])
			fireEvent.click(
				within(getDeleteConfirmModal()).getByRole("button", {
					name: buttonTextCancelDelete,
				})
			)

			await waitForModalToClose(getDeleteConfirmModal())
			expect(tryDeleteBooking).not.toHaveBeenCalled()
			expect(
				screen.getByTestId(`${bookingItemTestIdPrefix}${bookings[0].id}`)
			).toBeInTheDocument()
		})

		it("deletes a booking when the delete button is clicked", async () => {
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const bookingToDelete = bookings[0]

			clickDeleteBookingButton(renderResult, bookingToDelete)
			confirmDelete()

			await waitFor(() => {
				expect(
					screen.queryByTestId(
						`${bookingItemTestIdPrefix}${bookingToDelete.id}`
					)
				).toBeNull()
			})
			expect(getDeleteConfirmModal().open).toBe(false)
		})

		it("announces when a booking is deleted", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad([
				bookingOnMorning,
				bookingOnLunch,
			])

			clickDeleteBookingButton(renderResult, bookingOnMorning)
			confirmDelete()

			await waitFor(() => {
				expect(screen.getByRole("status")).toHaveTextContent(
					"Booking removed: Morning, 10:00 to 11:00."
				)
			})
		})

		it("shows an error message when the booking delete fails", async () => {
			const message = "Booking was not found"
			vi.mocked(tryDeleteBooking).mockResolvedValueOnce({
				valid: false,
				errors: [message],
			})
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()

			clickDeleteBookingButton(renderResult, bookings[0])
			confirmDelete()

			await expectErrorModalOpen(message)
			expect(getDeleteConfirmModal().open).toBe(false)
			expect(screen.getByRole("status")).toBeEmptyDOMElement()
			expect(
				screen.getByTestId(`${bookingItemTestIdPrefix}${bookings[0].id}`)
			).toBeInTheDocument()
		})

		it("shows the thrown error when deleting a booking fails", async () => {
			const message = "Failed to delete booking: Unexpected status 500"
			vi.mocked(tryDeleteBooking).mockRejectedValueOnce(
				new Error("Unexpected status 500")
			)
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()

			clickDeleteBookingButton(renderResult, bookings[0])
			confirmDelete()

			await expectErrorModalOpen(message)
			expect(
				screen.getByTestId(`${bookingItemTestIdPrefix}${bookings[0].id}`)
			).toBeInTheDocument()
		})
	})
})
