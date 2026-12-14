import { type ChangeEvent, type FormEvent, useId, useState } from "react"

import { createBooking } from "../../domain/bookings"
import {
	addBooking,
	selectActiveDate,
	selectIsMutationPending,
	updateBooking,
} from "../../store/bookings"
import type { BookingInfo } from "../../types/types"
import { useAppDispatch, useAppSelector } from "../hooks/store"
import {
	type BookingFormValues,
	type ErrorOnSubmit,
	formatValidationErrors,
	isFormField,
	toFormValues,
} from "./helpers"

export function useBookingForm({
	onSuccess,
	bookingInfo,
}: {
	onSuccess: (booking: BookingInfo) => void
	bookingInfo?: BookingInfo
}): {
	values: BookingFormValues
	errors: Array<ErrorOnSubmit>
	onChange: (event: ChangeEvent<HTMLInputElement>) => void
	onSubmit: (event: FormEvent<HTMLFormElement>) => void
} {
	const dispatch = useAppDispatch()
	const activeDate = useAppSelector(selectActiveDate)
	const isMutationPending = useAppSelector(selectIsMutationPending)

	const [values, setValues] = useState(() =>
		toFormValues({ activeDate, bookingInfo })
	)
	const errorIdPrefix = useId()
	const [errors, setErrors] = useState<Array<ErrorOnSubmit>>([])

	const onChange = (event: ChangeEvent<HTMLInputElement>) => {
		const { name, value } = event.target
		if (!isFormField(name) || values[name] === value) {
			return
		}

		setValues((current) => ({
			...current,
			[name]: value,
		}))
		setErrors((current) =>
			current.filter((error) => !error.fields.includes(name))
		)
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
			setErrors(
				formatValidationErrors({ errors, values, idPrefix: errorIdPrefix })
			)
			return
		}

		const isNewBooking = bookingInfo === undefined
		const action = isNewBooking ? addBooking : updateBooking

		dispatch(action(booking))
			.unwrap()
			.then(() => {
				setErrors([])
				onSuccess(booking)
			})
			.catch((errors) => {
				setErrors(
					formatValidationErrors({ errors, values, idPrefix: errorIdPrefix })
				)
			})
	}

	return {
		values,
		errors,
		onChange,
		onSubmit,
	}
}
