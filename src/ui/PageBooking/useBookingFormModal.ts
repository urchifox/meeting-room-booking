import { useState } from "react"

import type { BookingInfo } from "../../types/types"

export function useBookingFormModal() {
	const [isModalFormOpen, setIsModalFormOpen] = useState(false)
	const [bookingInfo, setBookingInfo] = useState<BookingInfo | undefined>(
		undefined
	)

	const openModalForm = (booking?: BookingInfo) => {
		setBookingInfo(booking)
		setIsModalFormOpen(true)
	}
    
	const closeModalForm = () => {
		setIsModalFormOpen(false)
		setBookingInfo(undefined)
	}

	return {
		openModalForm,
		closeModalForm,
		isModalFormOpen,
		bookingInfo,
	}
}
