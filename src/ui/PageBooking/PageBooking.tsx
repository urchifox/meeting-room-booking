import { useEffect } from "react"

import { getToday } from "../../domain/date"
import {
	BookingsStatus,
	activateDate,
	deleteBooking,
	loadBookingsForDay,
	retryLoadBookingsForDay,
	selectActiveDate,
	selectBookingsForActiveDate,
	selectIsMutationPending,
} from "../../store/bookings"
import type { BookingInfo, YearMonthDay } from "../../types/types"
import { BookingForm } from "../BookingForm/BookingForm"
import { BookingsList } from "../BookingsList/BookingsList"
import { Button } from "../Button/Button"
import { Modal } from "../Modal/Modal"
import { useAppDispatch, useAppSelector } from "../hooks/store"
import { useModalWithContent } from "../hooks/useModalWithContent"
import { getErrorMessage } from "../utils/error"
import { Input } from "../Input/Input"

export const loadingText = "Loading..."
export const errorText = "Error loading bookings"
export const noBookingsText = "No bookings found"
export const activeDateLabelText = "Date"
export const activeDateInputId = "bookings-list-date"
export const bookingModalTestId = "booking-modal"
export const errorModalTestId = "error-modal"
export const buttonTextAddBooking = "Add Booking"
export const buttonTextRetry = "Retry"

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

	const onError = (error: unknown) => {
		const errorMessage = getErrorMessage(error)
		openErrorModal(errorMessage)
	}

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
		dispatch(deleteBooking(id)).unwrap().catch(onError)
	}

	const onDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const newDate = (event.target.value || today) as YearMonthDay
		if (newDate === activeDate) {
			return
		}
		dispatch(activateDate(newDate))
	}

	const onRetryClick = () => {
		dispatch(retryLoadBookingsForDay(activeDate))
			.unwrap()
			.catch(() => {})
	}

	useEffect(() => {
		if (bookings !== null) {
			return
		}

		const request = dispatch(loadBookingsForDay(activeDate))
		void request.unwrap().catch(() => {})

		return request.abort
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [activeDate, dispatch])

	return (
		<section className="flex min-h-dvh flex-col gap-m bg-canvas p-l text-m text-ink">
			<h1 className="text-xl font-bold">Book a meeting room</h1>
			<Button onClick={onAddClick} disabled={isMutationPending}>
				{buttonTextAddBooking}
			</Button>
			<div className="flex flex-row gap-s">
				<label htmlFor={activeDateInputId}>{activeDateLabelText}</label>
				<Input
					type="date"
					id={activeDateInputId}
					name="active date"
					min={today}
					value={activeDate}
					onChange={onDateChange}
				/>
			</div>
			{(bookings === null || bookings === BookingsStatus.LOADING) && (
				<p>{loadingText}</p>
			)}
			{bookings === BookingsStatus.ERROR && (
				<>
					<p>{errorText}</p>
					<Button onClick={onRetryClick}>{buttonTextRetry}</Button>
				</>
			)}
			{Array.isArray(bookings) && bookings.length === 0 && (
				<p>{noBookingsText}</p>
			)}
			{Array.isArray(bookings) && bookings.length > 0 && (
				<BookingsList
					bookings={bookings}
					onDeleteClick={onDeleteClick}
					onEditClick={onEditClick}
				/>
			)}
			<Modal
				isOpen={isModalFormOpen}
				onClose={closeModalForm}
				testId={bookingModalTestId}
			>
				{isModalFormOpen && (
					<BookingForm
						bookingInfo={bookingInfo}
						onSuccess={closeModalForm}
						onError={onError}
					/>
				)}
			</Modal>
			<Modal
				isOpen={isErrorModalOpen}
				onClose={closeErrorModal}
				testId={errorModalTestId}
			>
				<p className="whitespace-pre-line">{errorMessage}</p>
			</Modal>
		</section>
	)
}
