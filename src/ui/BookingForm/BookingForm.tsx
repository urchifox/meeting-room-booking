import type { ReactElement } from "react"

import { getTimeAfter, getTimeBefore, getToday } from "../../domain/date"
import {
	END_TIME,
	MINIMUM_BOOKING_DURATION,
	START_TIME,
} from "../../domain/rules"
import { selectIsMutationPending } from "../../store/bookings"
import type { BookingInfo } from "../../types/types"
import { Button } from "../Button/Button"
import { Input } from "../Input/Input"
import { useAppSelector } from "../hooks/store"
import {
	BOOKING_FORM_FIELDS,
	bookingFormFieldLabels,
	getFieldAriaProps,
} from "./helpers"
import { useBookingForm } from "./useBookingForm"

const idPrefix = "booking-form-"
export const buttonTextAdd = "Add Booking"
export const buttonTextUpdate = "Update Booking"

export function BookingForm({
	onSuccess,
	bookingInfo,
}: {
	onSuccess: (booking: BookingInfo) => void
	bookingInfo?: BookingInfo
}): ReactElement {
	const isMutationPending = useAppSelector(selectIsMutationPending)
	const { values, errors, onChange, onSubmit } = useBookingForm({
		onSuccess,
		bookingInfo,
	})

	const isNewBooking = bookingInfo === undefined

	return (
		<form className="grid gap-5" onSubmit={onSubmit}>
			<div className="flex flex-col gap-1">
				<label
					className="text-muted"
					htmlFor={idPrefix + BOOKING_FORM_FIELDS.TITLE}
				>
					{bookingFormFieldLabels[BOOKING_FORM_FIELDS.TITLE]}
				</label>
				<Input
					type="text"
					id={idPrefix + BOOKING_FORM_FIELDS.TITLE}
					name={BOOKING_FORM_FIELDS.TITLE}
					value={values[BOOKING_FORM_FIELDS.TITLE]}
					onChange={onChange}
					{...getFieldAriaProps(BOOKING_FORM_FIELDS.TITLE, errors)}
				/>
			</div>
			<div className="grid grid-cols-[1fr_1fr] grid-rows-[auto_auto] gap-5 sm:grid-cols-[1fr_1fr_1fr] sm:grid-rows-[auto]">
				<div className="col-span-full flex flex-col gap-1 sm:col-1">
					<label
						className="text-muted"
						htmlFor={idPrefix + BOOKING_FORM_FIELDS.DATE}
					>
						{bookingFormFieldLabels[BOOKING_FORM_FIELDS.DATE]}
					</label>
					<Input
						type="date"
						id={idPrefix + BOOKING_FORM_FIELDS.DATE}
						name={BOOKING_FORM_FIELDS.DATE}
						value={values[BOOKING_FORM_FIELDS.DATE]}
						onChange={onChange}
						min={getToday()}
						required
						{...getFieldAriaProps(BOOKING_FORM_FIELDS.DATE, errors)}
					/>
				</div>
				<div className="flex flex-col gap-1">
					<label
						className="text-muted"
						htmlFor={idPrefix + BOOKING_FORM_FIELDS.START}
					>
						{bookingFormFieldLabels[BOOKING_FORM_FIELDS.START]}
					</label>
					<Input
						type="time"
						id={idPrefix + BOOKING_FORM_FIELDS.START}
						name={BOOKING_FORM_FIELDS.START}
						value={values[BOOKING_FORM_FIELDS.START]}
						onChange={onChange}
						min={START_TIME}
						max={getTimeBefore(END_TIME, MINIMUM_BOOKING_DURATION)}
						required
						{...getFieldAriaProps(BOOKING_FORM_FIELDS.START, errors)}
					/>
				</div>
				<div className="flex flex-col gap-1">
					<label
						className="text-muted"
						htmlFor={idPrefix + BOOKING_FORM_FIELDS.END}
					>
						{bookingFormFieldLabels[BOOKING_FORM_FIELDS.END]}
					</label>
					<Input
						type="time"
						id={idPrefix + BOOKING_FORM_FIELDS.END}
						name={BOOKING_FORM_FIELDS.END}
						value={values[BOOKING_FORM_FIELDS.END]}
						onChange={onChange}
						min={getTimeAfter(START_TIME, MINIMUM_BOOKING_DURATION)}
						max={END_TIME}
						required
						{...getFieldAriaProps(BOOKING_FORM_FIELDS.END, errors)}
					/>
				</div>
			</div>

			{errors.length > 0 && (
				<div
					role="alert"
					className="rounded-s border border-danger bg-danger-tint p-3 text-danger"
				>
					<ul className="grid list-none gap-1">
						{errors.map((error) => (
							<li key={error.id} id={error.id}>
								{error.message}
							</li>
						))}
					</ul>
				</div>
			)}

			<Button
				type="submit"
				text={isNewBooking ? buttonTextAdd : buttonTextUpdate}
				disabled={isMutationPending}
				appearance="solid"
			/>
		</form>
	)
}
