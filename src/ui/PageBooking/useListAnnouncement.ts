import { useState } from "react"

import type { BookingInfo } from "../../types/types"

export enum BookingChangeType {
	ADDED = "added",
	UPDATED = "updated",
	REMOVED = "removed",
}

const bookingChangeLabels = {
	[BookingChangeType.ADDED]: "Booking added",
	[BookingChangeType.UPDATED]: "Booking updated",
	[BookingChangeType.REMOVED]: "Booking removed",
}

type AnnounceBookingChangeProps = {
	change: BookingChangeType
	booking: BookingInfo
}

export function useListAnnouncement(): {
	listAnnouncement: string
	announceBookingChange: (props?: AnnounceBookingChangeProps) => void
} {
	const [listAnnouncement, setListAnnouncement] = useState("")

	const announceBookingChange = (props?: AnnounceBookingChangeProps) => {
		if (props === undefined) {
			setListAnnouncement("")
			return
		}
		const { change, booking } = props
		const title = booking.title ?? "No name"
		const label = bookingChangeLabels[change]
		const message = `${label}: ${title}, ${booking.timeRange.start} to ${booking.timeRange.end}.`
		setListAnnouncement(message)
	}

	return {
		listAnnouncement,
		announceBookingChange,
	}
}
