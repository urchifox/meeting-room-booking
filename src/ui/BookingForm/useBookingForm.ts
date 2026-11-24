import { type ChangeEvent, useState } from "react"

import { createBooking } from "../../domain/bookings"
import {
	addBooking,
	selectIsMutationPending,
	updateBooking,
} from "../../store/bookings"
import type { BookingInfo, HourMinute, YearMonthDay } from "../../types/types"
import { useAppDispatch, useAppSelector } from "../hooks/store"
import { getCurrentTime, getTimeAfter, getToday } from "../../domain/date"
import { MINIMUM_BOOKING_DURATION } from "../../domain/rules"

type BookingFormValues = {
	title: string
	date: "" | YearMonthDay
	start: "" | HourMinute
	end: "" | HourMinute
}

const defaultValues: BookingFormValues = {
	title: "",
	date: getToday(),
	start: getCurrentTime(),
	end: getTimeAfter(getCurrentTime(), MINIMUM_BOOKING_DURATION),
}

export function useBookingForm(
	closeModalForm: () => void,
	showErrorModal: (error: unknown) => void,
	bookingInfo?: BookingInfo
) {
	const dispatch = useAppDispatch()
	const isMutationPending = useAppSelector(selectIsMutationPending)

	const [values, setValues] = useState(() => toFormValues(bookingInfo))
	const [sourceBooking, setSourceBooking] = useState(bookingInfo)

	if (bookingInfo !== sourceBooking) {
		setSourceBooking(bookingInfo)
		setValues(toFormValues(bookingInfo))
	}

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

	const submitBooking = (event: React.FormEvent<HTMLFormElement>) => {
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
			showErrorModal(errors)
			return
		}

		const isNewBooking = bookingInfo === undefined
		const action = isNewBooking ? addBooking : updateBooking

		dispatch(action(booking))
			.unwrap()
			.then(closeModalForm)
			.catch(showErrorModal)
	}

	return {
		values,
		onChange,
		submitBooking,
	}
}

function toFormValues(bookingInfo?: BookingInfo): BookingFormValues {
	return {
		title: bookingInfo?.title ?? defaultValues.title,
		date: bookingInfo?.date ?? defaultValues.date,
		start: bookingInfo?.timeRange.start ?? defaultValues.start,
		end: bookingInfo?.timeRange.end ?? defaultValues.end,
	}
}

function isFormField(name: string): name is keyof BookingFormValues {
	return Object.keys(defaultValues).includes(name)
}
