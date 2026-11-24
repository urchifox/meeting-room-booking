import styles from "./PageBooking.module.css"

import { useEffect } from "react"

import { getToday } from "../../domain/date"
import {
	BookingsStatus,
	activateDate,
	deleteBooking,
	loadBookingsForDay,
	retryLoadBookingsForDay,
	selectActiveDate,
	selectIsMutationPending,
} from "../../store/bookings"
import { selectBookingsForActiveDate } from "../../store/bookings/bookingsSlice"
import type { BookingInfo, YearMonthDay } from "../../types/types"
import { getErrorMessage } from "../../utils/error"
import { BookingForm } from "../BookingForm/BookingForm"
import { BookingsList } from "../BookingsList/BookingsList"
import { Button } from "../Button/Button"
import { Modal } from "../Modal/Modal"
import { useAppDispatch, useAppSelector } from "../hooks/store"
import { useModalWithContent } from "../hooks/useModalWithContent"

export function PageBooking() {
	const today = getToday()
	const dispatch = useAppDispatch()
	const activeDate = useAppSelector(selectActiveDate)
	const isMutationPending = useAppSelector(selectIsMutationPending)
	const bookings = useAppSelector(selectBookingsForActiveDate)
	const {
		open: openModalForm,
		close: closeModalForm,
		isOpen: isModalFormOpen,
		content: bookingInfo,
	} = useModalWithContent<BookingInfo | undefined>(undefined)
	const {
		open: openErrorModal,
		close: closeErrorModal,
		isOpen: isErrorModalOpen,
		content: errorMessage,
	} = useModalWithContent<string>("")

	const onAddClick = () => {
		if (isMutationPending) {
			return
		}
		openModalForm(undefined)
	}

	const onEditClick = (booking: BookingInfo) => {
		if (isMutationPending) {
			return
		}
		openModalForm(booking)
	}

	const onDeleteClick = (id: string) => {
		if (isMutationPending) {
			return
		}
		dispatch(deleteBooking(id)).unwrap().catch(openErrorModal)
	}

	const onDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const newDate = event.target.value ?? today
		dispatch(activateDate(newDate as YearMonthDay))
	}

	const onRetryClick = () => {
		dispatch(retryLoadBookingsForDay(activeDate)).unwrap().catch(openErrorModal)
	}

	const onFormError = (error: unknown) => {
		const errorMessage = getErrorMessage(error)
		openErrorModal(errorMessage)
	}

	useEffect(() => {
		if (bookings !== null) {
			return
		}

		const request = dispatch(loadBookingsForDay(activeDate))
		void request.unwrap().catch()

		return request.abort
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [activeDate, dispatch])

	return (
		<section className={styles.pageBooking}>
			<h1>Book a meeting room</h1>
			<Button onClick={onAddClick} disabled={isMutationPending}>
				Add Booking
			</Button>
			<input
				type="date"
				id="bookings-list-date"
				name="date"
				min={today}
				value={activeDate}
				onChange={onDateChange}
			/>
			{(bookings === null || bookings === BookingsStatus.LOADING) && (
				<p>Loading...</p>
			)}
			{bookings === BookingsStatus.ERROR && (
				<>
					<p>Error loading bookings</p>
					<Button onClick={onRetryClick} disabled={isMutationPending}>
						Retry
					</Button>
				</>
			)}
			{Array.isArray(bookings) && (
				<BookingsList
					bookings={bookings}
					onDeleteClick={onDeleteClick}
					onEditClick={onEditClick}
				/>
			)}
			<Modal isOpen={isModalFormOpen} onClose={closeModalForm}>
				{isModalFormOpen && (
					<BookingForm
						bookingInfo={bookingInfo}
						onSuccess={closeModalForm}
						onError={onFormError}
					/>
				)}
			</Modal>
			<Modal isOpen={isErrorModalOpen} onClose={closeErrorModal}>
				<p className={styles.errorMessage}>{errorMessage}</p>
			</Modal>
		</section>
	)
}
