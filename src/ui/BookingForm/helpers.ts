import { isHourMinute, isYearMonthDay } from "../../domain/date"
import { ValidationError } from "../../domain/validation"
import type { BookingInfo, HourMinute, YearMonthDay } from "../../types/types"
import { getErrorMessagesArray } from "../../utils/error"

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

export function toFormValues({
	activeDate,
	bookingInfo,
}: {
	activeDate: YearMonthDay
	bookingInfo?: BookingInfo
}): BookingFormValues {
	const defaultValues = getDefaultFormValues(activeDate)

	return {
		title: bookingInfo?.title ?? defaultValues.title,
		date: bookingInfo?.date ?? defaultValues.date,
		start: bookingInfo?.timeRange.start ?? defaultValues.start,
		end: bookingInfo?.timeRange.end ?? defaultValues.end,
	}
}

export function getDefaultFormValues(
	activeDate: YearMonthDay
): BookingFormValues {
	return {
		title: "",
		date: activeDate,
		start: "",
		end: "",
	}
}

export function isFormField(name: string): name is BOOKING_FORM_FIELDS {
	return Object.values(BOOKING_FORM_FIELDS).includes(
		name as BOOKING_FORM_FIELDS
	)
}

export type ErrorOnSubmit = {
	id: string
	message: string
	fields: Array<BOOKING_FORM_FIELDS>
}

export function formatValidationErrors({
	errors,
	values,
	idPrefix,
}: {
	errors: unknown
	values: BookingFormValues
	idPrefix: string
}): Array<ErrorOnSubmit> {
	return getErrorMessagesArray(errors).map((message, index) => ({
		id: `${idPrefix}-${index}`,
		message,
		fields: getInvalidFields(message, values),
	}))
}

function getInvalidFields(
	error: string,
	values: BookingFormValues
): Array<BOOKING_FORM_FIELDS> {
	if (!isValidationError(error)) {
		return []
	}

	switch (error) {
		case ValidationError.WRONG_DATE_FORMAT:
			return getFieldsWithWrongFormat(values)
		case ValidationError.PAST_DATE:
			return [BOOKING_FORM_FIELDS.DATE]
		case ValidationError.PAST_TIME:
			return [BOOKING_FORM_FIELDS.START]
		case ValidationError.TIME_RANGE_INVALID:
		case ValidationError.TIME_RANGE_NOT_IN_WORKING_DAY:
		case ValidationError.DURATION_INVALID:
		case ValidationError.TIME_RANGE_OVERLAPPING:
			return [BOOKING_FORM_FIELDS.START, BOOKING_FORM_FIELDS.END]
		default:
			return []
	}
}

const validationErrorMessages: ReadonlySet<string> = new Set(
	Object.values(ValidationError)
)

function isValidationError(message: string): message is ValidationError {
	return validationErrorMessages.has(message)
}

function getFieldsWithWrongFormat(
	values: BookingFormValues
): Array<BOOKING_FORM_FIELDS> {
	const fields: Array<BOOKING_FORM_FIELDS> = []
	if (!isYearMonthDay(values.date)) {
		fields.push(BOOKING_FORM_FIELDS.DATE)
	}
	if (!isHourMinute(values.start)) {
		fields.push(BOOKING_FORM_FIELDS.START)
	}
	if (!isHourMinute(values.end)) {
		fields.push(BOOKING_FORM_FIELDS.END)
	}
	return fields
}

export function getFieldAriaProps(
	field: BOOKING_FORM_FIELDS,
	errors: Array<ErrorOnSubmit>
): {
	"aria-invalid"?: true
	"aria-describedby"?: string
} {
	const describedBy = errors
		.filter((error) => error.fields.includes(field))
		.map((error) => error.id)
		.join(" ")

	if (describedBy === "") {
		return {}
	}

	return {
		"aria-invalid": true,
		"aria-describedby": describedBy,
	}
}
