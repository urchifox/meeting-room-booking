import { ValidationError } from "../../domain/validation"
import type { YearMonthDay } from "../../types/types"
import { BOOKING_FORM_FIELDS } from "./constants"
import {
	type BookingFormValues,
	type ErrorOnSubmit,
	formatValidationErrors,
	getFieldAriaProps,
} from "./helpers"

const idPrefix = "error"
const date = "2026-10-28" satisfies YearMonthDay

const formValues: BookingFormValues = {
	[BOOKING_FORM_FIELDS.TITLE]: "",
	[BOOKING_FORM_FIELDS.DATE]: date,
	[BOOKING_FORM_FIELDS.START]: "11:00",
	[BOOKING_FORM_FIELDS.END]: "12:00",
}

const timeRangeFields = [BOOKING_FORM_FIELDS.START, BOOKING_FORM_FIELDS.END]

describe("formatValidationErrors", () => {
	it.each([
		{
			message: ValidationError.PAST_DATE,
			fields: [BOOKING_FORM_FIELDS.DATE],
		},
		{
			message: ValidationError.PAST_TIME,
			fields: [BOOKING_FORM_FIELDS.START],
		},
		{
			message: ValidationError.TIME_RANGE_INVALID,
			fields: timeRangeFields,
		},
		{
			message: ValidationError.TIME_RANGE_NOT_IN_WORKING_DAY,
			fields: timeRangeFields,
		},
		{
			message: ValidationError.DURATION_INVALID,
			fields: timeRangeFields,
		},
		{
			message: ValidationError.TIME_RANGE_OVERLAPPING,
			fields: timeRangeFields,
		},
		{
			message: "A booking with this id already exists",
			fields: [],
		},
	])("points $message at $fields", ({ message, fields }) => {
		expect(
			formatValidationErrors({
				errors: [message],
				values: formValues,
				idPrefix,
			})
		).toEqual([
			{
				id: `${idPrefix}-0`,
				message,
				fields,
			},
		])
	})

	it("points a format error at only the inputs that failed", () => {
		expect(
			formatValidationErrors({
				errors: [ValidationError.WRONG_DATE_FORMAT],
				values: {
					...formValues,
					[BOOKING_FORM_FIELDS.DATE]: "",
					[BOOKING_FORM_FIELDS.END]: "",
				},
				idPrefix,
			})
		).toEqual([
			{
				id: `${idPrefix}-0`,
				message: ValidationError.WRONG_DATE_FORMAT,
				fields: [BOOKING_FORM_FIELDS.DATE, BOOKING_FORM_FIELDS.END],
			},
		])
	})

	it("numbers each message from the prefix", () => {
		expect(
			formatValidationErrors({
				errors: [ValidationError.PAST_DATE, ValidationError.PAST_TIME],
				values: formValues,
				idPrefix,
			}).map((error) => error.id)
		).toEqual([`${idPrefix}-0`, `${idPrefix}-1`])
	})
})

describe("getFieldAriaProps", () => {
	const errors = [
		{
			id: "error-0",
			message: ValidationError.PAST_TIME,
			fields: [BOOKING_FORM_FIELDS.START],
		},
		{
			id: "error-1",
			message: ValidationError.TIME_RANGE_INVALID,
			fields: timeRangeFields,
		},
		{
			id: "error-2",
			message: ValidationError.DURATION_INVALID,
			fields: timeRangeFields,
		},
	] satisfies Array<ErrorOnSubmit>

	it("describes a field with every message that includes it", () => {
		expect(getFieldAriaProps(BOOKING_FORM_FIELDS.START, errors)).toEqual({
			"aria-invalid": true,
			"aria-describedby": "error-0 error-1 error-2",
		})
		expect(getFieldAriaProps(BOOKING_FORM_FIELDS.END, errors)).toEqual({
			"aria-invalid": true,
			"aria-describedby": "error-1 error-2",
		})
	})

	it("returns no aria props for a field with no message", () => {
		expect(getFieldAriaProps(BOOKING_FORM_FIELDS.DATE, errors)).toEqual({})
		expect(getFieldAriaProps(BOOKING_FORM_FIELDS.TITLE, errors)).toEqual({})
	})
})
