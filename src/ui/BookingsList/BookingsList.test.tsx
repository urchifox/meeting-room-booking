// @vitest-environment happy-dom
import { within, fireEvent } from "@testing-library/react"
import {
	bookingOnEvening,
	bookingOnLunch,
	bookingOnMorning,
	bookingsOnDefaultDay,
} from "../../test/mocks"
import { renderWrapped } from "../../test/uiHelpers"
import type { BookingInfo } from "../../types/types"
import { buttonDeleteText, buttonEditText } from "../BookingItem/BookingItem"
import { BookingsList } from "./BookingsList"

function renderBookingsList(
	props: {
		bookings?: Array<BookingInfo>
		onDeleteClick?: (id: string) => void
		onEditClick?: (booking: BookingInfo) => void
	} = {}
) {
	const {
		bookings = bookingsOnDefaultDay,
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
		const bookingItem = renderResult.getByTestId(testedBooking.id)
		const item = within(bookingItem)
        const deleteButton = item.getByRole("button", { name: buttonDeleteText })
        const editButton = item.getByRole("button", { name: buttonEditText })
		
        fireEvent.click(deleteButton)
		fireEvent.click(editButton)

		expect(onDeleteClick).toHaveBeenCalledWith(testedBooking.id)
		expect(onEditClick).toHaveBeenCalledWith(testedBooking)
	})
})
