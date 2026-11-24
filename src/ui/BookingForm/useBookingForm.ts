import { type ChangeEvent, useState } from "react"

import { isHourMinute, isYearMonthDay } from "../../domain/date"
import type { BookingInfo, HourMinute, YearMonthDay } from "../../types/types"

type BookingFormValues = {
	title: string
	date: "" | YearMonthDay
	start: "" | HourMinute
	end: "" | HourMinute
}

const defaultValues: BookingFormValues = {
	title: "",
	date: "",
	start: "",
	end: "",
}

export function useBookingForm(
	onSubmit: (booking: BookingInfo) => void,
    showErrorModal: (error: unknown) => void,
	bookingInfo?: BookingInfo
) {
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

	const submitBooking = () => {
		if (
			!isYearMonthDay(values.date) ||
			!isHourMinute(values.start) ||
			!isHourMinute(values.end)
		) {
			showErrorModal("Invalid date or time. Please check the format and try again.")
			return
		}

		onSubmit({
			id: bookingInfo?.id ?? crypto.randomUUID(),
			date: values.date,
			timeRange: {
				start: values.start,
				end: values.end,
			},
			title: values.title === "" ? undefined : values.title,
		})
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
