import styles from "./BookingForm.module.css"

import { getToday } from "../../domain/date"
import { END_TIME, START_TIME } from "../../domain/rules"
import { selectIsMutationPending } from "../../store/bookings"
import type { BookingInfo } from "../../types/types"
import { Button } from "../Button/Button"
import { useAppSelector } from "../hooks/store"
import { useBookingForm } from "./useBookingForm"

export function BookingForm({
	bookingInfo,
	onSubmit,
	showErrorModal,
}: {
	bookingInfo?: BookingInfo
	onSubmit: (booking: BookingInfo) => void
	showErrorModal: (error: unknown) => void
}) {
	const isMutationPending = useAppSelector(selectIsMutationPending)
	const { values, onChange, submitBooking } = useBookingForm(
		onSubmit,
		showErrorModal,
		bookingInfo
	)

	return (
		<form
			className={styles.bookingForm}
			onSubmit={(event) => {
				event.preventDefault()
				submitBooking()
			}}
		>
			<h2>Add Booking</h2>
			<div className={styles.formGroup}>
				<label htmlFor="title">Title</label>
				<input
					type="text"
					id="title"
					name="title"
					value={values.title}
					onChange={onChange}
				/>
			</div>
			<div className={styles.formGroup}>
				<label htmlFor="date">Date</label>
				<input
					type="date"
					id="booking-date"
					name="date"
					value={values.date}
					onChange={onChange}
					min={getToday()}
					required
				/>
			</div>
			<div className={styles.formGroup}>
				<label htmlFor="start">Start</label>
				<input
					type="time"
					id="start"
					name="start"
					value={values.start}
					onChange={onChange}
					min={START_TIME}
					max={END_TIME}
					required
				/>
			</div>
			<div className={styles.formGroup}>
				<label htmlFor="end">End</label>
				<input
					type="time"
					id="end"
					name="end"
					value={values.end}
					onChange={onChange}
					min={START_TIME}
					max={END_TIME}
					required
				/>
			</div>

			<Button onClick={submitBooking} disabled={isMutationPending}>
				{bookingInfo ? "Update Booking" : "Add Booking"}
			</Button>
		</form>
	)
}
