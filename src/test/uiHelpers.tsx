import { fireEvent, render, within } from "@testing-library/react"
import { type ReactElement, StrictMode } from "react"
import { Provider } from "react-redux"

import { store } from "../store"
import type { BookingInfo } from "../types/types"
import type { BOOKING_FORM_FIELDS } from "../ui/BookingForm/useBookingForm"
import {
	bookingItemTestIdPrefix,
	buttonTextDelete,
	buttonTextEdit,
} from "../ui/BookingItem/BookingItem"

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

export function getSubmitButton(container: HTMLElement) {
	return container.querySelector('button[type="submit"]')
}

export function fillAndSubmitForm(
	container: HTMLElement,
	values: Partial<Record<BOOKING_FORM_FIELDS, string>>
) {
	for (const [field, value] of Object.entries(values)) {
		const input = container.querySelector(`input[name="${field}"]`)
		if (!(input instanceof HTMLInputElement) || value === undefined) {
			throw new Error(`Input ${field} not found`)
		}

		fireEvent.change(input, { target: { value } })
	}

	const submitButton = getSubmitButton(container) as HTMLButtonElement

	fireEvent.click(submitButton)
}
