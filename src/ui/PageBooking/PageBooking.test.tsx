// @vitest-environment happy-dom
import {
	type RenderResult,
	act,
	fireEvent,
	waitFor,
	within,
} from "@testing-library/react"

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
import { buttonTextUpdate } from "../BookingForm/BookingForm"
import { BOOKING_FORM_FIELDS } from "../BookingForm/helpers"
import { bookingItemTestIdPrefix } from "../BookingItem/BookingItem"
import {
	PageBooking,
	activeDateLabelText,
	bookingModalTestId,
	buttonTextAddBooking,
	buttonTextRetry,
	errorModalTestId,
	errorText,
	loadingText,
	modalTitleTextAdd,
	modalTitleTextUpdate,
	noBookingsText,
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
	await result.renderResult.findByText(bookings[0].title ?? "")

	return { ...result, bookings }
}

function clickAddBookingButton(renderResult: RenderResult) {
	fireEvent.click(
		renderResult.getByRole("button", { name: buttonTextAddBooking })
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

async function expectErrorModalOpen(
	renderResult: RenderResult,
	errors: string | Array<string>
) {
	const errorModal = renderResult.getByTestId(
		errorModalTestId
	) as HTMLDialogElement
	const messages = Array.isArray(errors) ? errors : [errors]

	await waitFor(() => {
		expect(errorModal.open).toBe(true)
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

			renderResult.getByText(loadingText)
			expect(renderResult.container).toMatchSnapshot()
		})

		it("renders correctly when bookings are loaded", async () => {
			const { promise, resolve } = createDeferred<Array<BookingInfo>>()
			const { renderResult } = renderPageBooking({ promise })

			resolve([bookingOnMorning])

			await renderResult.findByText(bookingOnMorning.title ?? "")
			expect(renderResult.container).toMatchSnapshot()
		})

		it("renders correctly when there are no bookings", async () => {
			const { renderResult } = renderPageBooking({
				bookings: [],
			})

			await renderResult.findByText(noBookingsText)
			expect(renderResult.container).toMatchSnapshot()
		})

		it("renders correctly when error", async () => {
			const { renderResult } = renderPageBooking({
				error: new Error("offline"),
			})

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
			const dateInput = renderResult.getByLabelText(activeDateLabelText)

			fireEvent.change(dateInput, { target: { value: mockedTomorrow } })

			await renderResult.findByText(bookingOnOtherDate.title ?? "")
			expect(renderResult.container).toMatchSnapshot()
		})

		it("reloads bookings when the retry button is clicked after a load error", async () => {
			const { renderResult } = renderPageBooking({
				error: new Error("offline"),
			})

			await renderResult.findByText(errorText)
			mockGetBookings({
				bookings: bookingsOnMockedToday,
			})

			fireEvent.click(
				renderResult.getByRole("button", { name: buttonTextRetry })
			)

			await renderResult.findByText(bookingsOnMockedToday[0].title ?? "")
		})

		it("keeps the retry button when the date input is cleared after a load error", async () => {
			const { renderResult } = renderPageBooking({
				error: new Error("offline"),
			})

			await renderResult.findByRole("button", { name: buttonTextRetry })

			fireEvent.change(renderResult.getByLabelText(activeDateLabelText), {
				target: { value: "" },
			})

			await renderResult.findByRole("button", { name: buttonTextRetry })
			expect(renderResult.getByLabelText(activeDateLabelText)).toHaveValue(
				mockedToday
			)
		})

		it("shows the retry button again when the retried load fails", async () => {
			const { promise, reject } = createDeferred<Array<BookingInfo>>()
			const { renderResult } = renderPageBooking({
				error: new Error("offline"),
			})

			await renderResult.findByRole("button", { name: buttonTextRetry })
			mockGetBookings({ promise })

			fireEvent.click(
				renderResult.getByRole("button", { name: buttonTextRetry })
			)

			await renderResult.findByText(loadingText)
			expect(
				renderResult.queryByRole("button", { name: buttonTextRetry })
			).toBeNull()

			await act(async () => {
				reject(new Error("still offline"))
				await promise.catch(() => undefined)
			})

			await renderResult.findByRole("button", { name: buttonTextRetry })
			expect(renderResult.getByText(errorText)).toBeInTheDocument()
		})
	})

	describe("add", () => {
		it("opens the add booking modal when the add booking button is clicked", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad()
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement

			clickAddBookingButton(renderResult)

			expectModalOpenWithHeading(modal, modalTitleTextAdd)
		})

		it("shows default values when add is opened after an edit is closed", async () => {
			const booking = bookingOnMorning
			const { renderResult } = await renderAndWaitBookingsLoad()
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement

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

			clickAddBookingButton(renderResult)

			expectModalOpenWithHeading(modal, modalTitleTextAdd)
			expectBookingFormValues(modal)
		})

		it("closes the modal and updates the list when a booking is added", async () => {
			const { renderResult } = await renderAndWaitBookingsLoad()
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement
			const list = renderResult.getByRole("list")

			clickAddBookingButton(renderResult)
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
				within(list).getByRole("heading", { name: bookingOnEvening.title })
			).toBeInTheDocument()
		})

		it("shows an error message when the booking add fails", async () => {
			const errors = ["Date is in the past", "Time is in the past"]
			vi.mocked(tryAddBooking).mockResolvedValueOnce({
				valid: false,
				errors,
			})
			const { renderResult } = await renderAndWaitBookingsLoad()
			const bookingModal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement

			clickAddBookingButton(renderResult)
			fillForm({
				container: bookingModal,
				submit: true,
				values: {
					[BOOKING_FORM_FIELDS.START]: bookingOnEvening.timeRange.start,
					[BOOKING_FORM_FIELDS.END]: bookingOnEvening.timeRange.end,
				},
			})

			await expectErrorModalOpen(renderResult, errors)
		})

		it("keeps the typed values in the booking dialog when a failed save is dismissed", async () => {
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
			const { renderResult } = await renderAndWaitBookingsLoad()
			const bookingModal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement
			const errorModal = renderResult.getByTestId(
				errorModalTestId
			) as HTMLDialogElement

			clickAddBookingButton(renderResult)
			fillForm({
				container: bookingModal,
				submit: true,
				values,
			})

			await expectErrorModalOpen(renderResult, errors)
			closeModalByButton(errorModal)
			await waitForModalToClose(errorModal)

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
			const addButton = renderResult.getByRole("button", {
				name: buttonTextAddBooking,
			})

			clickDeleteBookingButton(renderResult, bookings[0])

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
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement

			clickEditBookingButton(renderResult, bookings[0])

			expectModalOpenWithHeading(modal, modalTitleTextUpdate)
		})

		it("shows the booking values when edit is opened after an add is closed", async () => {
			const booking = bookingOnMorning
			const { renderResult } = await renderAndWaitBookingsLoad()
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement

			clickAddBookingButton(renderResult)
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
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement
			const list = renderResult.getByRole("list")

			clickEditBookingButton(renderResult, bookingOnMorning)
			fillForm({
				container: modal,
				submit: true,
				values: {
					[BOOKING_FORM_FIELDS.TITLE]: updatedTitle,
				},
			})

			await waitForModalToClose(modal)
			expect(
				within(list).queryByRole("heading", {
					name: bookingOnMorning.title,
				})
			).toBeNull()
			expect(
				within(list).getByRole("heading", { name: updatedTitle })
			).toBeInTheDocument()
		})

		it("removes the booking from the current list when it is edited to another date", async () => {
			const bookings: Array<BookingInfo> = [bookingOnMorning, bookingOnLunch]
			const { renderResult } = await renderAndWaitBookingsLoad(bookings)
			const modal = renderResult.getByTestId(
				bookingModalTestId
			) as HTMLDialogElement
			const list = renderResult.getByRole("list")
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
			expect(
				within(list).queryByRole("heading", {
					name: bookingOnMorning.title,
				})
			).toBeNull()
			expect(
				within(list).getByRole("heading", { name: bookingOnLunch.title })
			).toBeInTheDocument()
		})

		it("shows an error message when the booking update fails", async () => {
			const errors = ["Date is in the past", "Time is in the past"]
			vi.mocked(tryUpdateBooking).mockResolvedValueOnce({
				valid: false,
				errors,
			})
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()

			clickEditBookingButton(renderResult, bookings[0])
			fireEvent.click(
				renderResult.getByRole("button", { name: buttonTextUpdate })
			)

			await expectErrorModalOpen(renderResult, errors)
		})
	})

	describe("delete", () => {
		it("deletes a booking when the delete button is clicked", async () => {
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()
			const bookingToDelete = bookings[0]

			clickDeleteBookingButton(renderResult, bookingToDelete)

			await waitFor(() => {
				expect(
					renderResult.queryByTestId(
						`${bookingItemTestIdPrefix}${bookingToDelete.id}`
					)
				).toBeNull()
			})
		})

		it("shows an error message when the booking delete fails", async () => {
			const errors = ["Booking was not found"]
			vi.mocked(tryDeleteBooking).mockResolvedValueOnce({
				valid: false,
				errors,
			})
			const { renderResult, bookings } = await renderAndWaitBookingsLoad()

			clickDeleteBookingButton(renderResult, bookings[0])

			await expectErrorModalOpen(renderResult, errors)
		})
	})
})
