// @vitest-environment happy-dom
import { type RenderResult, act, fireEvent } from "@testing-library/react"

import { store } from "../../store"
import { deleteBooking } from "../../store/bookings"
import { renderWrapped } from "../../test/uiHelpers"
import type { BookingInfo } from "../../types/types"
import { BookingItem, buttonDeleteText, buttonEditText } from "./BookingItem"

const defaultBooking = {
	id: "1",
	title: "Test Booking",
	date: "2026-01-01",
	timeRange: { start: "10:00", end: "11:00" },
} satisfies BookingInfo

function renderBookingItem(
	props: {
		booking?: BookingInfo
		onDeleteClick?: (id: string) => void
		onEditClick?: (booking: BookingInfo) => void
	} = {}
) {
	const {
		booking = defaultBooking,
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

function getDeleteButton(renderResult: RenderResult) {
	return renderResult.getByRole("button", { name: buttonDeleteText })
}
function getEditButton(renderResult: RenderResult) {
	return renderResult.getByRole("button", { name: buttonEditText })
}

describe("BookingItem", () => {
	beforeEach(() => {
		vi.resetAllMocks()
	})

	it.each([
		defaultBooking,
		{
			...defaultBooking,
			title: undefined,
		},
	])("renders correctly with all kinds of bookings", (booking) => {
		const { renderResult } = renderBookingItem({ booking })

		expect(renderResult.container).toMatchSnapshot()
	})

	it("updates buttons when mutation pending changes", () => {
		const { renderResult, booking } = renderBookingItem()
		const deleteButton = getDeleteButton(renderResult)
		const editButton = getEditButton(renderResult)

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
		const { renderResult, onDeleteClick } = renderBookingItem()
		const deleteButton = getDeleteButton(renderResult)

		fireEvent.click(deleteButton)

		expect(onDeleteClick).toHaveBeenCalledWith("1")
	})

	it("calls onEditClick when edit button is clicked", () => {
		const { renderResult, onEditClick, booking } = renderBookingItem()
		const editButton = getEditButton(renderResult)

		fireEvent.click(editButton)

		expect(onEditClick).toHaveBeenCalledWith(booking)
	})
})
