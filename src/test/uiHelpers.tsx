import { fireEvent, render, within } from "@testing-library/react"
import { type ReactElement, StrictMode } from "react"
import { Provider } from "react-redux"

import { store } from "../store"
import type { BookingInfo } from "../types/types"
import { buttonTextAdd, buttonTextUpdate } from "../ui/BookingForm/BookingForm"
import {
	BOOKING_FORM_FIELDS,
	bookingFormFieldLabels,
	getDefaultFormValues,
	toFormValues,
} from "../ui/BookingForm/helpers"
import {
	bookingItemTestIdPrefix,
	buttonTextDelete,
	buttonTextEdit,
} from "../ui/BookingItem/BookingItem"

const submitButtonNameRegExp = new RegExp(`^(${buttonTextAdd}|${buttonTextUpdate})$`)

type RenderWrappedProps = {
	ui: ReactElement
	isStrictMode?: boolean
	withStore?: boolean
}

export function renderWrapped(props: RenderWrappedProps) {
	const content = getContent(props)

	return render(content)
}

export function rerenderWrapped(
	props: RenderWrappedProps & {
		renderResult: ReturnType<typeof render>
	}
) {
	const content = getContent(props)

	return props.renderResult.rerender(content)
}

function getContent({ ui, isStrictMode, withStore }: RenderWrappedProps) {
	let component = ui

	if (withStore) {
		component = <Provider store={store}>{ui}</Provider>
	}
	if (isStrictMode) {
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
}) {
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
) {
	const { editButton } = getBookingItem({ renderResult, booking })

	fireEvent.click(editButton)
}

export function clickDeleteBookingButton(
	renderResult: ReturnType<typeof render>,
	booking: BookingInfo
) {
	const { deleteButton } = getBookingItem({ renderResult, booking })

	fireEvent.click(deleteButton)
}

export function closeModalByButton(modal: HTMLElement) {
	fireEvent.click(within(modal).getByRole("button", { name: "Close" }))
}

export function getSubmitButton(container: HTMLElement) {
	return within(container).getByRole("button", { name: submitButtonNameRegExp })
}

export function getBookingFormInput(
	container: HTMLElement,
	field: BOOKING_FORM_FIELDS
) {
	return within(container).getByLabelText<HTMLInputElement>(
		bookingFormFieldLabels[field]
	)
}

export function expectBookingFormValues(
	container: HTMLElement,
	bookingInfo?: BookingInfo
) {
	const values = toFormValues(bookingInfo)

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
}) {
	const defaultValues = getDefaultFormValues()

	for (const [field, value] of Object.entries(values)) {
		const fieldName = field as BOOKING_FORM_FIELDS
		const fieldValue = value ?? defaultValues[fieldName]
		const input = getBookingFormInput(container, fieldName)
		fireEvent.change(input, {
			target: { value: fieldValue },
		})
	}

	if (submit) {
		fireEvent.click(getSubmitButton(container))
	}
}
