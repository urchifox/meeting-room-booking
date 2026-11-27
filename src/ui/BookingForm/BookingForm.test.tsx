// @vitest-environment happy-dom
import {
	type RenderResult,
	act,
	fireEvent,
	waitFor,
} from "@testing-library/react"

import { ValidationError } from "../../domain/validation"
import { store } from "../../store"
import { addBooking } from "../../store/bookings"
import { bookingOnMorning, mockedTomorrow } from "../../test/mocks"
import { renderWrapped } from "../../test/uiHelpers"
import type { BookingInfo } from "../../types/types"
import { BookingForm } from "./BookingForm"
import { BOOKING_FORM_FIELDS } from "./useBookingForm"

function renderBookingForm(
	props: {
		bookingInfo?: BookingInfo
		onSuccess?: () => void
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

function getSubmitButton(renderResult: RenderResult) {
	return renderResult.container.querySelector('button[type="submit"]')
}

function fillAndSubmitForm(
	renderResult: RenderResult,
	values: Partial<Record<BOOKING_FORM_FIELDS, string>>
) {
	for (const [field, value] of Object.entries(values)) {
		const input = renderResult.container.querySelector(`input[name="${field}"]`)
		if (!(input instanceof HTMLInputElement) || value === undefined) {
			throw new Error(`Input ${field} not found`)
		}

		fireEvent.change(input, { target: { value } })
	}

	const submitButton = getSubmitButton(renderResult) as HTMLButtonElement

	fireEvent.click(submitButton)
}

describe("BookingForm", () => {
	it.each([undefined, bookingOnMorning])("renders correctly", (bookingInfo) => {
		const { renderResult } = renderBookingForm({ bookingInfo })

		expect(renderResult.container).toMatchSnapshot()
	})

	it("updates submit button when mutation pending changes", () => {
		const { renderResult } = renderBookingForm({
			bookingInfo: bookingOnMorning,
		})
		const submitButton = getSubmitButton(renderResult)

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

		fillAndSubmitForm(renderResult, {
			[BOOKING_FORM_FIELDS.TITLE]: bookingOnMorning.title,
			[BOOKING_FORM_FIELDS.DATE]: mockedTomorrow,
			[BOOKING_FORM_FIELDS.START]: bookingOnMorning.timeRange.start,
			[BOOKING_FORM_FIELDS.END]: bookingOnMorning.timeRange.end,
		})

		await waitFor(() => {
			expect(onSuccess).toHaveBeenCalledWith({ valid: true })
		})
		expect(onError).not.toHaveBeenCalled()
	})

	it("calls onError when form is submitted with invalid data", async () => {
		const { renderResult, onSuccess, onError } = renderBookingForm()

		fillAndSubmitForm(renderResult, {
			[BOOKING_FORM_FIELDS.DATE]: mockedTomorrow,
			[BOOKING_FORM_FIELDS.START]: "15:00",
			[BOOKING_FORM_FIELDS.END]: "15:10",
		})

		await waitFor(() => {
			expect(onError).toHaveBeenCalledWith([ValidationError.DURATION_INVALID])
		})
		expect(onSuccess).not.toHaveBeenCalled()
	})
})
