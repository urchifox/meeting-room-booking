import addIcon from "./add.svg"

import { type ReactElement, useEffect } from "react"

import { getToday } from "../../domain/date"
import {
	activateDate,
	deleteBooking,
	isBookingsError,
	isBookingsLoading,
	loadBookingsForDay,
	retryLoadBookingsForDay,
	selectActiveDate,
	selectBookingsForActiveDate,
	selectIsMutationPending,
} from "../../store/bookings"
import type { BookingInfo, YearMonthDay } from "../../types/types"
import { getErrorMessage } from "../../utils/error"
import { BookingForm } from "../BookingForm/BookingForm"
import { BookingsList } from "../BookingsList/BookingsList"
import { Button } from "../Button/Button"
import { Input } from "../Input/Input"
import { Modal } from "../Modal/Modal"
import { useAppDispatch, useAppSelector } from "../hooks/store"
import { useModalWithContent } from "../hooks/useModalWithContent"
import { BookingChangeType, useListAnnouncement } from "./useListAnnouncement"

export const loadingText = "Loading..."
export const errorText = "Error loading bookings"
export const noBookingsText = "No bookings found"
export const activeDateLabelText = "Date"
export const activeDateInputId = "bookings-list-date"
export const bookingModalTestId = "booking-modal"
export const errorModalTestId = "error-modal"
export const buttonTextAddBooking = "Add Booking"
export const buttonTextRetry = "Retry"
export const buttonTextCancelDelete = "Cancel"
export const buttonTextConfirmDelete = "Delete"
export const modalTitleTextAdd = "Add Booking"
export const modalTitleTextUpdate = "Edit Booking"
export const modalTitleTextDelete = "Delete booking?"
export const deleteConfirmModalTestId = "delete-confirm-modal"

function describeBooking(booking: BookingInfo): string {
	const title = booking.title ?? "No name"
	return `${title}, ${booking.timeRange.start} to ${booking.timeRange.end}`
}

export function PageBooking(): ReactElement {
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
	const {
		open: openDeleteConfirm,
		close: closeDeleteConfirm,
		isOpen: isDeleteConfirmOpen,
		content: bookingToDelete,
	} = useModalWithContent<BookingInfo | undefined>(undefined)
	const { listAnnouncement, announceBookingChange } = useListAnnouncement()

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

	const onFormSuccess = (booking: BookingInfo) => {
		const change =
			bookingInfo === undefined
				? BookingChangeType.ADDED
				: BookingChangeType.UPDATED
		announceBookingChange({ change, booking })
		closeModalForm()
	}

	const onDeleteClick = (booking: BookingInfo) => {
		if (isMutationPending) {
			return
		}
		openDeleteConfirm(booking)
	}

	const onConfirmDelete = () => {
		if (bookingToDelete === undefined || isMutationPending) {
			return
		}

		const booking = bookingToDelete
		closeDeleteConfirm()
		dispatch(deleteBooking(booking.id))
			.unwrap()
			.then(() => {
				announceBookingChange({ change: BookingChangeType.REMOVED, booking })
			})
			.catch(onError)
	}

	const onDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const inputDate = event.target.value
		const newDate = (inputDate === "" ? today : inputDate) as YearMonthDay
		if (newDate === activeDate) {
			return
		}
		announceBookingChange()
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

		const request = dispatch(loadBookingsForDay({ date: activeDate }))
		void request.unwrap().catch(() => {})

		return request.abort
		// eslint-disable-next-line react-hooks/exhaustive-deps -- bookings is omitted so a completed load does not re-run this effect
	}, [activeDate, dispatch])

	return (
		<section className="flex min-h-dvh flex-col gap-5 bg-canvas px-3 py-6 text-m text-ink sm:px-10 md:px-20 md:py-15">
			<div className="mx-auto w-full max-w-200">
				<h1 className="mb-[1em] text-xl font-bold text-balance text-accent">
					Book a&#160;meeting room
				</h1>
				<div className="mx-auto mb-5 grid grid-cols-[auto_1fr] grid-rows-[auto_auto] flex-row items-center gap-3 gap-y-8 sm:grid-cols-[auto_1fr_auto] sm:grid-rows-[auto]">
					<label className="text-m text-muted" htmlFor={activeDateInputId}>
						{activeDateLabelText}
					</label>
					<Input
						className="mr-auto"
						type="date"
						id={activeDateInputId}
						name="active date"
						min={today}
						value={activeDate}
						onChange={onDateChange}
					/>
					<Button
						className="col-span-full row-1 sm:col-3"
						text={buttonTextAddBooking}
						onClick={onAddClick}
						disabled={isMutationPending}
						appearance="solid"
						iconUrl={addIcon}
					/>
				</div>
				{(bookings === null || isBookingsLoading(bookings)) && (
					<p className="mt-10 text-l text-muted">{loadingText}</p>
				)}
				{isBookingsError(bookings) && (
					<>
						<p className="mt-10 mb-2 text-center text-l text-muted">
							{errorText}
						</p>
						<p className="mb-2 text-center text-m whitespace-pre-line text-danger">
							{bookings.message}
						</p>
						<Button
							className="mx-auto"
							appearance="solid"
							text={buttonTextRetry}
							onClick={onRetryClick}
						/>
					</>
				)}
				{/* eslint-disable-next-line jsx-a11y/no-redundant-roles -- status is the polite live region for list updates */}
				<output className="sr-only" role="status" aria-live="polite">
					{listAnnouncement}
				</output>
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
			</div>
			<Modal
				isOpen={isModalFormOpen}
				onClose={closeModalForm}
				testId={bookingModalTestId}
				title={
					bookingInfo === undefined ? modalTitleTextAdd : modalTitleTextUpdate
				}
			>
				{isModalFormOpen && (
					<BookingForm bookingInfo={bookingInfo} onSuccess={onFormSuccess} />
				)}
			</Modal>
			<Modal
				isOpen={isDeleteConfirmOpen}
				onClose={closeDeleteConfirm}
				testId={deleteConfirmModalTestId}
				title={modalTitleTextDelete}
			>
				{bookingToDelete !== undefined && (
					<div className="grid gap-5">
						<p>
							{describeBooking(bookingToDelete)} will be removed. This cannot be
							undone.
						</p>
						<div className="flex flex-wrap gap-3">
							<Button
								text={buttonTextCancelDelete}
								onClick={closeDeleteConfirm}
								appearance="outlined"
							/>
							<Button
								text={buttonTextConfirmDelete}
								onClick={onConfirmDelete}
								disabled={isMutationPending}
								appearance="solid"
							/>
						</div>
					</div>
				)}
			</Modal>
			<Modal
				isOpen={isErrorModalOpen}
				onClose={closeErrorModal}
				testId={errorModalTestId}
				title="Error"
			>
				<p className="whitespace-pre-line">{errorMessage}</p>
			</Modal>
		</section>
	)
}
