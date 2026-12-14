import type { ReactElement } from "react"

import type { BookingInfo } from "../../types/types"
import { BookingItem } from "../BookingItem/BookingItem"

export function BookingsList({
	bookings,
	onDeleteClick,
	onEditClick,
}: {
	bookings: Array<BookingInfo>
	onDeleteClick: (booking: BookingInfo) => void
	onEditClick: (booking: BookingInfo) => void
}): ReactElement {
	const items = bookings.map((booking) => {
		return (
			<BookingItem
				key={booking.id}
				booking={booking}
				onDeleteClick={onDeleteClick}
				onEditClick={onEditClick}
			/>
		)
	})

	return <ul className="mx-auto flex w-full flex-col gap-3">{items}</ul>
}
