import { store } from "../../store"
import { selectActiveDate } from "../../store/bookings"
import type { BookingInfo, HourMinute, YearMonthDay } from "../../types/types"

export enum BOOKING_FORM_FIELDS {
	TITLE = "title",
	DATE = "date",
	START = "start",
	END = "end",
}

export const bookingFormFieldLabels: Record<BOOKING_FORM_FIELDS, string> = {
	[BOOKING_FORM_FIELDS.TITLE]: "Title",
	[BOOKING_FORM_FIELDS.DATE]: "Date",
	[BOOKING_FORM_FIELDS.START]: "Start",
	[BOOKING_FORM_FIELDS.END]: "End",
}

export type BookingFormValues = {
	[BOOKING_FORM_FIELDS.TITLE]: string
	[BOOKING_FORM_FIELDS.DATE]: "" | YearMonthDay
	[BOOKING_FORM_FIELDS.START]: "" | HourMinute
	[BOOKING_FORM_FIELDS.END]: "" | HourMinute
}

export function toFormValues(bookingInfo?: BookingInfo): BookingFormValues {
	const defaultValues = getDefaultFormValues()

	return {
		title: bookingInfo?.title ?? defaultValues.title,
		date: bookingInfo?.date ?? defaultValues.date,
		start: bookingInfo?.timeRange.start ?? defaultValues.start,
		end: bookingInfo?.timeRange.end ?? defaultValues.end,
	}
}

export function getDefaultFormValues(): BookingFormValues {
	return {
		title: "",
		date: selectActiveDate(store.getState()),
		start: "",
		end: "",
	}
}

export function isFormField(name: string): name is BOOKING_FORM_FIELDS {
	return Object.values(BOOKING_FORM_FIELDS).includes(
		name as BOOKING_FORM_FIELDS
	)
}
