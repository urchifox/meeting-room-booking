import { type ChangeEvent, type FormEvent, useState } from "react"

import { createBooking } from "../../domain/bookings"
import {
	addBooking,
	selectActiveDate,
	selectIsMutationPending,
	updateBooking,
} from "../../store/bookings"
import type { BookingInfo } from "../../types/types"
import { useAppDispatch, useAppSelector } from "../hooks/store"
import { type BookingFormValues, isFormField, toFormValues } from "./helpers"

export function useBookingForm({
	onSuccess,
	onError,
	bookingInfo,
}: {
	onSuccess: (booking: BookingInfo) => void
	onError: (error: unknown) => void
	bookingInfo?: BookingInfo
}): {
	values: BookingFormValues
	onChange: (event: ChangeEvent<HTMLInputElement>) => void
	onSubmit: (event: FormEvent<HTMLFormElement>) => void
} {
	const dispatch = useAppDispatch()
	const activeDate = useAppSelector(selectActiveDate)
	const isMutationPending = useAppSelector(selectIsMutationPending)

	const [values, setValues] = useState(() =>
		toFormValues({ activeDate, bookingInfo })
	)

	const onChange = (event: ChangeEvent<HTMLInputElement>) => {
		const { name, value } = event.target
		if (!isFormField(name)) {
			return
		}

		setValues((current) => ({
			...current,
			[name]: value,
		}))
	}

	const onSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		if (isMutationPending) {
			return
		}

		const { errors, booking } = createBooking(
			{
				date: values.date,
				start: values.start,
				end: values.end,
				title: values.title,
			},
			bookingInfo?.id
		)

		if (errors !== null) {
			onError(errors)
			return
		}

		const isNewBooking = bookingInfo === undefined
		const action = isNewBooking ? addBooking : updateBooking

		dispatch(action(booking))
			.unwrap()
			.then(() => {
				onSuccess(booking)
			})
			.catch(onError)
	}

	return {
		values,
		onChange,
		onSubmit,
	}
}
