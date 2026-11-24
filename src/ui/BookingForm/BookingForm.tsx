import styles from "./BookingForm.module.css"

import { getToday } from "../../domain/date"
import { END_TIME, START_TIME } from "../../domain/rules"
import { selectIsMutationPending } from "../../store/bookings"
import type { BookingInfo } from "../../types/types"
import { Button } from "../Button/Button"
import { useAppSelector } from "../hooks/store"
import { useBookingForm } from "./useBookingForm"

export function BookingForm({
	onSuccess,
	onError,
	bookingInfo,
}: {
	onSuccess: () => void,
	onError: (error: unknown) => void,
	bookingInfo?: BookingInfo
}) {
	const isMutationPending = useAppSelector(selectIsMutationPending)
	const { values, onChange, onSubmit } = useBookingForm({
		onSuccess,
		onError,
		bookingInfo
	})

	const isNewBooking = bookingInfo === undefined

	return (
		<form className={styles.bookingForm} onSubmit={onSubmit}>
			<h2>{isNewBooking ? "Add Booking" : "Update Booking"}</h2>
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

			<Button type="submit" disabled={isMutationPending}>
				{isNewBooking ? "Add Booking" : "Update Booking"}
			</Button>
		</form>
	)
}
