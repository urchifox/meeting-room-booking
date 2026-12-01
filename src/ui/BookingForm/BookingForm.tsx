import styles from "./BookingForm.module.css"

import { getTimeAfter, getTimeBefore, getToday } from "../../domain/date"
import {
	END_TIME,
	MINIMUM_BOOKING_DURATION,
	START_TIME,
} from "../../domain/rules"
import { selectIsMutationPending } from "../../store/bookings"
import type { BookingInfo } from "../../types/types"
import { Button } from "../Button/Button"
import { useAppSelector } from "../hooks/store"
import { BOOKING_FORM_FIELDS, bookingFormFieldLabels } from "./helpers"
import { useBookingForm } from "./useBookingForm"

const idPrefix = "booking-form-"
export const titleTextAdd = "Add Booking"
export const titleTextUpdate = "Update Booking"
export const buttonTextAdd = "Add Booking"
export const buttonTextUpdate = "Update Booking"

export function BookingForm({
	onSuccess,
	onError,
	bookingInfo,
}: {
	onSuccess: () => void
	onError: (error: unknown) => void
	bookingInfo?: BookingInfo
}) {
	const isMutationPending = useAppSelector(selectIsMutationPending)
	const { values, onChange, onSubmit } = useBookingForm({
		onSuccess,
		onError,
		bookingInfo,
	})

	const isNewBooking = bookingInfo === undefined

	return (
		<form className={styles.bookingForm} onSubmit={onSubmit}>
			<h2>{isNewBooking ? titleTextAdd : titleTextUpdate}</h2>
			<div className={styles.formGroup}>
				<label htmlFor={idPrefix + BOOKING_FORM_FIELDS.TITLE}>
					{bookingFormFieldLabels[BOOKING_FORM_FIELDS.TITLE]}
				</label>
				<input
					type="text"
					id={idPrefix + BOOKING_FORM_FIELDS.TITLE}
					name={BOOKING_FORM_FIELDS.TITLE}
					value={values[BOOKING_FORM_FIELDS.TITLE]}
					onChange={onChange}
				/>
			</div>
			<div className={styles.formGroup}>
				<label htmlFor={idPrefix + BOOKING_FORM_FIELDS.DATE}>
					{bookingFormFieldLabels[BOOKING_FORM_FIELDS.DATE]}
				</label>
				<input
					type="date"
					id={idPrefix + BOOKING_FORM_FIELDS.DATE}
					name={BOOKING_FORM_FIELDS.DATE}
					value={values[BOOKING_FORM_FIELDS.DATE]}
					onChange={onChange}
					min={getToday()}
					required
				/>
			</div>
			<div className={styles.formGroup}>
				<label htmlFor={idPrefix + BOOKING_FORM_FIELDS.START}>
					{bookingFormFieldLabels[BOOKING_FORM_FIELDS.START]}
				</label>
				<input
					type="time"
					id={idPrefix + BOOKING_FORM_FIELDS.START}
					name={BOOKING_FORM_FIELDS.START}
					value={values[BOOKING_FORM_FIELDS.START]}
					onChange={onChange}
					min={START_TIME}
					max={getTimeBefore(END_TIME, MINIMUM_BOOKING_DURATION)}
					required
				/>
			</div>
			<div className={styles.formGroup}>
				<label htmlFor={idPrefix + BOOKING_FORM_FIELDS.END}>
					{bookingFormFieldLabels[BOOKING_FORM_FIELDS.END]}
				</label>
				<input
					type="time"
					id={idPrefix + BOOKING_FORM_FIELDS.END}
					name={BOOKING_FORM_FIELDS.END}
					value={values[BOOKING_FORM_FIELDS.END]}
					onChange={onChange}
					min={getTimeAfter(START_TIME, MINIMUM_BOOKING_DURATION)}
					max={END_TIME}
					required
				/>
			</div>

			<Button type="submit" disabled={isMutationPending}>
				{isNewBooking ? buttonTextAdd : buttonTextUpdate}
			</Button>
		</form>
	)
}
