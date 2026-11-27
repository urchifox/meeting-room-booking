// @vitest-environment happy-dom
import { fireEvent } from "@testing-library/react"

import {
	bookingOnEvening,
	bookingOnLunch,
	bookingOnMorning,
	bookingsOnMockedToday,
} from "../../test/mocks"
import { getBookingItem, renderWrapped } from "../../test/uiHelpers"
import type { BookingInfo } from "../../types/types"
import { BookingsList } from "./BookingsList"

function renderBookingsList(
	props: {
		bookings?: Array<BookingInfo>
		onDeleteClick?: (id: string) => void
		onEditClick?: (booking: BookingInfo) => void
	} = {}
) {
	const {
		bookings = bookingsOnMockedToday,
		onDeleteClick = vi.fn(),
		onEditClick = vi.fn(),
	} = props

	const renderResult = renderWrapped({
		ui: (
			<BookingsList
				bookings={bookings}
				onDeleteClick={onDeleteClick}
				onEditClick={onEditClick}
			/>
		),
		withStore: true,
	})

	return {
		bookings,
		onDeleteClick,
		onEditClick,
		renderResult,
	}
}

describe("BookingsList", () => {
	beforeEach(() => {
		vi.resetAllMocks()
	})

	it.for<Array<BookingInfo>>([
		[],
		[bookingOnMorning],
		[bookingOnMorning, bookingOnLunch, bookingOnEvening],
	])("renders correctly", (bookings) => {
		const { renderResult } = renderBookingsList({ bookings })

		expect(renderResult.container).toMatchSnapshot()
	})

	it("provides callbacks to delete and edit bookings", () => {
		const bookings = [bookingOnMorning, bookingOnLunch, bookingOnEvening]
		const { onDeleteClick, onEditClick, renderResult } = renderBookingsList({
			bookings,
		})
		const testedBooking = bookings[1]
		const { deleteButton, editButton } = getBookingItem({
			renderResult,
			booking: testedBooking,
		})

		fireEvent.click(deleteButton)
		fireEvent.click(editButton)

		expect(onDeleteClick).toHaveBeenCalledWith(testedBooking.id)
		expect(onEditClick).toHaveBeenCalledWith(testedBooking)
	})
})
