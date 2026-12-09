import { fireEvent, render, within } from "@testing-library/react"
import { type ReactElement, StrictMode } from "react"
import { Provider } from "react-redux"

import { store } from "../store"
import { selectActiveDate } from "../store/bookings"
import type { BookingInfo } from "../types/types"
import { buttonTextAdd, buttonTextUpdate } from "../ui/BookingForm/BookingForm"
import {
	BOOKING_FORM_FIELDS,
	bookingFormFieldLabels,
	toFormValues,
} from "../ui/BookingForm/helpers"
import {
	bookingItemTestIdPrefix,
	buttonTextDelete,
	buttonTextEdit,
} from "../ui/BookingItem/BookingItem"

const submitButtonNameRegExp = new RegExp(
	`^(${buttonTextAdd}|${buttonTextUpdate})$`
)

type RenderWrappedProps = {
	ui: ReactElement
	isStrictMode?: boolean
	withStore?: boolean
}

export function renderWrapped(
	props: RenderWrappedProps
): ReturnType<typeof render> {
	const content = getContent(props)

	return render(content)
}

export function rerenderWrapped(
	props: RenderWrappedProps & {
		renderResult: ReturnType<typeof render>
	}
): void {
	const content = getContent(props)

	return props.renderResult.rerender(content)
}

function getContent({ ui, isStrictMode, withStore }: RenderWrappedProps) {
	let component = ui

	if (withStore === true) {
		component = <Provider store={store}>{ui}</Provider>
	}
	if (isStrictMode === true) {
		component = <StrictMode>{component}</StrictMode>
	}

	return component
}

export function getBookingItem({
	renderResult,
	booking,
}: {
	renderResult: ReturnType<typeof render>
	booking: BookingInfo
}): {
	bookingItem: HTMLElement
	deleteButton: HTMLElement
	editButton: HTMLElement
} {
	const bookingItem = renderResult.getByTestId(
		`${bookingItemTestIdPrefix}${booking.id}`
	)
	const item = within(bookingItem)
	const deleteButton = item.getByRole("button", { name: buttonTextDelete })
	const editButton = item.getByRole("button", { name: buttonTextEdit })
	return { bookingItem, deleteButton, editButton }
}

export function clickEditBookingButton(
	renderResult: ReturnType<typeof render>,
	booking: BookingInfo
): void {
	const { editButton } = getBookingItem({ renderResult, booking })

	fireEvent.click(editButton)
}

export function clickDeleteBookingButton(
	renderResult: ReturnType<typeof render>,
	booking: BookingInfo
): void {
	const { deleteButton } = getBookingItem({ renderResult, booking })

	fireEvent.click(deleteButton)
}

export function closeModalByButton(modal: HTMLElement): void {
	fireEvent.click(within(modal).getByRole("button", { name: "Close" }))
}

export function getSubmitButton(container: HTMLElement): HTMLElement {
	return within(container).getByRole("button", { name: submitButtonNameRegExp })
}

export function getBookingFormInput(
	container: HTMLElement,
	field: BOOKING_FORM_FIELDS
): HTMLInputElement {
	return within(container).getByLabelText<HTMLInputElement>(
		bookingFormFieldLabels[field]
	)
}

export function expectBookingFormValues(
	container: HTMLElement,
	bookingInfo?: BookingInfo
): void {
	const values = toFormValues({
		activeDate: selectActiveDate(store.getState()),
		bookingInfo,
	})

	for (const field of Object.values(BOOKING_FORM_FIELDS)) {
		expect(getBookingFormInput(container, field).value).toBe(values[field])
	}
}

export function fillForm({
	container,
	values,
	submit,
}: {
	container: HTMLElement
	values: Partial<Record<BOOKING_FORM_FIELDS, string>>
	submit?: boolean
}): void {
	for (const [field, value] of Object.entries(values)) {
		const input = getBookingFormInput(container, field as BOOKING_FORM_FIELDS)
		fireEvent.change(input, {
			target: { value },
		})
	}

	if (submit === true) {
		fireEvent.click(getSubmitButton(container))
	}
}
