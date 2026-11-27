import { render, within } from "@testing-library/react"
import { type ReactElement, StrictMode } from "react"
import { Provider } from "react-redux"

import { store } from "../store"
import type { BookingInfo } from "../types/types"
import { buttonDeleteText, buttonEditText } from "../ui/BookingItem/BookingItem"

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
	const bookingItem = renderResult.getByTestId(booking.id)
	const item = within(bookingItem)
	const deleteButton = item.getByRole("button", { name: buttonDeleteText })
	const editButton = item.getByRole("button", { name: buttonEditText })
	return { bookingItem, deleteButton, editButton }
}
