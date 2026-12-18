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

export const buttonTextAdd = "Add Booking"
export const buttonTextUpdate = "Update Booking"
