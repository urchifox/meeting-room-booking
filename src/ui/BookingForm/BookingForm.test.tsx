// @vitest-environment happy-dom
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react"

import { ValidationError } from "../../domain/validation"
import { store } from "../../store"
import { addBooking } from "../../store/bookings"
import {
	bookingOnMorning,
	mockedTomorrow,
	mockedYesterday,
} from "../../test/mocks"
import {
	expectBookingFormValues,
	fillForm,
	getBookingFormInput,
	getSubmitButton,
	renderWrapped,
} from "../../test/uiHelpers"
import type { BookingInfo } from "../../types/types"
import { BookingForm } from "./BookingForm"
import { BOOKING_FORM_FIELDS } from "./constants"

function renderBookingForm(
	props: {
		bookingInfo?: BookingInfo
		onSuccess?: (booking: BookingInfo) => void
	} = {}
) {
	const { bookingInfo, onSuccess = vi.fn() } = props

	const renderResult = renderWrapped({
		ui: <BookingForm onSuccess={onSuccess} bookingInfo={bookingInfo} />,
		withStore: true,
	})

	return { renderResult, bookingInfo, onSuccess }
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
		const { renderResult, onSuccess } = renderBookingForm()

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
		expect(screen.queryByRole("alert")).not.toBeInTheDocument()
	})

	it("shows a submit error in the form", async () => {
		const { renderResult, onSuccess } = renderBookingForm()

		fillForm({
			container: renderResult.container,
			submit: true,
			values: {
				[BOOKING_FORM_FIELDS.DATE]: mockedTomorrow,
				[BOOKING_FORM_FIELDS.START]: "15:00",
				[BOOKING_FORM_FIELDS.END]: "15:10",
			},
		})

		const alert = await screen.findByRole("alert")
		const message = within(alert).getByText(ValidationError.DURATION_INVALID)
		const start = getBookingFormInput(
			renderResult.container,
			BOOKING_FORM_FIELDS.START
		)
		const end = getBookingFormInput(
			renderResult.container,
			BOOKING_FORM_FIELDS.END
		)

		expect(start).toHaveAttribute("aria-describedby", message.id)
		expect(end).toHaveAttribute("aria-describedby", message.id)
		expect(onSuccess).not.toHaveBeenCalled()
	})

	it("removes a submit error when a connected field changes", async () => {
		const { renderResult } = renderBookingForm()

		fillForm({
			container: renderResult.container,
			submit: true,
			values: {
				[BOOKING_FORM_FIELDS.DATE]: mockedYesterday,
				[BOOKING_FORM_FIELDS.START]: "15:00",
				[BOOKING_FORM_FIELDS.END]: "10:00",
			},
		})

		const alert = await screen.findByRole("alert")
		const end = getBookingFormInput(
			renderResult.container,
			BOOKING_FORM_FIELDS.END
		)

		fireEvent.change(
			getBookingFormInput(renderResult.container, BOOKING_FORM_FIELDS.TITLE),
			{ target: { value: "Standup" } }
		)

		expect(screen.getByRole("alert")).toBe(alert)

		fireEvent.change(end, { target: { value: "16:00" } })

		const alertAfterChange = screen.getByRole("alert")
		expect(alertAfterChange).toHaveTextContent(ValidationError.PAST_DATE)
		expect(alertAfterChange).toHaveTextContent(ValidationError.PAST_TIME)
		expect(alertAfterChange).not.toHaveTextContent(
			ValidationError.TIME_RANGE_INVALID
		)
		expect(alertAfterChange).not.toHaveTextContent(
			ValidationError.DURATION_INVALID
		)
		expect(end).not.toHaveAttribute("aria-invalid")
	})
})
