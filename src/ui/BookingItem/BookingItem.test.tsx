// @vitest-environment happy-dom
import { act, screen } from "@testing-library/react"

import { store } from "../../store"
import { deleteBooking } from "../../store/bookings"
import { bookingOnLunch, bookingOnMorning } from "../../test/mocks"
import {
	clickDeleteBookingButton,
	clickEditBookingButton,
	renderWrapped,
} from "../../test/uiHelpers"
import type { BookingInfo } from "../../types/types"
import { buttonTextDelete, buttonTextEdit } from "./constants"
import { BookingItem } from "./BookingItem"

function renderBookingItem(
	props: {
		booking?: BookingInfo
		onDeleteClick?: (booking: BookingInfo) => void
		onEditClick?: (booking: BookingInfo) => void
	} = {}
) {
	const {
		booking = bookingOnMorning,
		onDeleteClick = vi.fn(),
		onEditClick = vi.fn(),
	} = props

	const renderResult = renderWrapped({
		ui: (
			<BookingItem
				booking={booking}
				onDeleteClick={onDeleteClick}
				onEditClick={onEditClick}
			/>
		),
		withStore: true,
	})

	return {
		renderResult,
		booking,
		onDeleteClick,
		onEditClick,
	}
}

function getDeleteButton() {
	return screen.getByRole("button", { name: buttonTextDelete })
}
function getEditButton() {
	return screen.getByRole("button", { name: buttonTextEdit })
}

describe("BookingItem", () => {
	it.each([
		bookingOnMorning,
		{
			...bookingOnLunch,
			title: undefined,
		},
	])("renders correctly with all kinds of bookings", (booking) => {
		const { renderResult } = renderBookingItem({ booking })

		expect(renderResult.container).toMatchSnapshot()
	})

	it("updates buttons when mutation pending changes", () => {
		const { booking } = renderBookingItem()
		const deleteButton = getDeleteButton()
		const editButton = getEditButton()

		expect(editButton).toBeEnabled()
		expect(deleteButton).toBeEnabled()

		const requestId = "mutation-pending-test"
		act(() => {
			store.dispatch(deleteBooking.pending(requestId, booking.id))
		})

		expect(editButton).toBeDisabled()
		expect(deleteButton).toBeDisabled()

		act(() => {
			store.dispatch(
				deleteBooking.fulfilled({ valid: true }, requestId, booking.id)
			)
		})

		expect(editButton).toBeEnabled()
		expect(deleteButton).toBeEnabled()
	})

	it("calls onDeleteClick when delete button is clicked", () => {
		const { renderResult, onDeleteClick, booking } = renderBookingItem()

		clickDeleteBookingButton(renderResult, booking)

		expect(onDeleteClick).toHaveBeenCalledWith(booking)
	})

	it("calls onEditClick when edit button is clicked", () => {
		const { renderResult, onEditClick, booking } = renderBookingItem()

		clickEditBookingButton(renderResult, booking)

		expect(onEditClick).toHaveBeenCalledWith(booking)
	})
})
