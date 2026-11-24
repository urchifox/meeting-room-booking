import styles from "./PageBooking.module.css"

import { useEffect } from "react"

import { getToday } from "../../domain/date"
import {
	BookingsStatus,
	activateDate,
	addBooking,
	deleteBooking,
	loadBookingsForDay,
	retryLoadBookingsForDay,
	selectActiveDate,
	selectIsMutationPending,
	updateBooking,
} from "../../store/bookings"
import { selectBookingsForActiveDate } from "../../store/bookings/bookingsSlice"
import type { BookingInfo, YearMonthDay } from "../../types/types"
import { BookingForm } from "../BookingForm/BookingForm"
import { BookingsList } from "../BookingsList/BookingsList"
import { Button } from "../Button/Button"
import { Modal } from "../Modal/Modal"
import { useAppDispatch, useAppSelector } from "../hooks/store"
import { useBookingFormModal } from "./useBookingFormModal"
import { useErrorModal } from "./useErrorModal"

export function PageBooking() {
	const today = getToday()
	const dispatch = useAppDispatch()
	const activeDate = useAppSelector(selectActiveDate)
	const isMutationPending = useAppSelector(selectIsMutationPending)
	const bookings = useAppSelector(selectBookingsForActiveDate)
	const { openModalForm, closeModalForm, isModalFormOpen, bookingInfo } =
		useBookingFormModal()
	const { showErrorModal, closeErrorModal, errorMessage, isErrorModalOpen } =
		useErrorModal()

	const onAddClick = () => {
		if (isMutationPending) {
			return
		}
		openModalForm()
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
		dispatch(deleteBooking(id)).unwrap().catch(showErrorModal)
	}

	const onSubmit = (booking: BookingInfo) => {
		if (isMutationPending) {
			return
		}
		const isNewBooking = bookingInfo === undefined
		const action = isNewBooking ? addBooking : updateBooking

		dispatch(action(booking))
			.unwrap()
			.then(closeModalForm)
			.catch(showErrorModal)
	}

	const onDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const newDate = event.target.value ?? today
		dispatch(activateDate(newDate as YearMonthDay))
	}

	const onRetryClick = () => {
		dispatch(retryLoadBookingsForDay(activeDate)).unwrap().catch(showErrorModal)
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
				<BookingForm
					bookingInfo={bookingInfo}
					onSubmit={onSubmit}
					showErrorModal={showErrorModal}
				/>
			</Modal>
			<Modal isOpen={isErrorModalOpen} onClose={closeErrorModal}>
				<p className={styles.errorMessage}>{errorMessage}</p>
			</Modal>
		</section>
	)
}
