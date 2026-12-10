// @vitest-environment happy-dom
import { act, waitFor } from "@testing-library/react"

import { store } from "../../store"
import { addBooking } from "../../store/bookings"
import { bookingOnMorning, mockedTomorrow } from "../../test/mocks"
import {
	expectBookingFormValues,
	fillForm,
	getSubmitButton,
	renderWrapped,
} from "../../test/uiHelpers"
import type { BookingInfo } from "../../types/types"
import { BookingForm } from "./BookingForm"
import { BOOKING_FORM_FIELDS } from "./helpers"

function renderBookingForm(
	props: {
		bookingInfo?: BookingInfo
		onSuccess?: (booking: BookingInfo) => void
		onError?: (error: unknown) => void
	} = {}
) {
	const { bookingInfo, onSuccess = vi.fn(), onError = vi.fn() } = props

	const renderResult = renderWrapped({
		ui: (
			<BookingForm
				onSuccess={onSuccess}
				onError={onError}
				bookingInfo={bookingInfo}
			/>
		),
		withStore: true,
	})

	return { renderResult, bookingInfo, onSuccess, onError }
}

describe("BookingForm", () => {
	it.each([undefined, bookingOnMorning])("renders correctly", (bookingInfo) => {
		const { renderResult } = renderBookingForm({ bookingInfo })

		expectBookingFormValues(renderResult.container, bookingInfo)
		expect(renderResult.container).toMatchSnapshot()
	})

	it("updates submit button when mutation pending changes", () => {
		const { renderResult } = renderBookingForm({
			bookingInfo: bookingOnMorning,
		})
		const submitButton = getSubmitButton(renderResult.container)

		expect(submitButton).toBeEnabled()

		const requestId = "mutation-pending-test"
		act(() => {
			store.dispatch(addBooking.pending(requestId, bookingOnMorning))
		})
		expect(submitButton).toBeDisabled()

		act(() => {
			store.dispatch(
				addBooking.fulfilled({ valid: true }, requestId, bookingOnMorning)
			)
		})

		expect(submitButton).toBeEnabled()
	})

	it("calls onSuccess when form is submitted", async () => {
		const { renderResult, onSuccess, onError } = renderBookingForm()

		fillForm({
			container: renderResult.container,
			submit: true,
			values: {
				[BOOKING_FORM_FIELDS.TITLE]: bookingOnMorning.title,
				[BOOKING_FORM_FIELDS.DATE]: mockedTomorrow,
				[BOOKING_FORM_FIELDS.START]: bookingOnMorning.timeRange.start,
				[BOOKING_FORM_FIELDS.END]: bookingOnMorning.timeRange.end,
			},
		})

		await waitFor(() => {
			expect(onSuccess).toHaveBeenCalled()
		})
		expect(onError).not.toHaveBeenCalled()
	})

	it("calls onError when form is submitted with invalid data", async () => {
		const { renderResult, onSuccess, onError } = renderBookingForm()

		fillForm({
			container: renderResult.container,
			submit: true,
			values: {
				[BOOKING_FORM_FIELDS.DATE]: mockedTomorrow,
				[BOOKING_FORM_FIELDS.START]: "15:00",
				[BOOKING_FORM_FIELDS.END]: "15:10",
			},
		})

		await waitFor(() => {
			expect(onError).toHaveBeenCalled()
		})
		expect(onSuccess).not.toHaveBeenCalled()
	})
})
