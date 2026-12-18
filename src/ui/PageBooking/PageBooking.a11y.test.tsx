// @vitest-environment jsdom
import { fireEvent, screen, within } from "@testing-library/react"

import { tryAddBooking } from "../../domain/bookings"
import { installJsdomDialog } from "../../test/jsdomDialog"
import { bookingOnEvening, bookingOnMorning } from "../../test/mocks"
import { pageAxe } from "../../test/pageAxe"
import { mockGetBookings } from "../../test/storeHelpers"
import { fillForm, renderWrapped } from "../../test/uiHelpers"
import { BOOKING_FORM_FIELDS } from "../BookingForm/constants"
import { PageBooking } from "./PageBooking"
import { buttonTextAddBooking, modalTitleTextAdd } from "./constants"

vi.mock("../../domain/bookings", async () => {
	const actual = await vi.importActual<typeof import("../../domain/bookings")>(
		"../../domain/bookings"
	)
	return {
		...actual,
		getBookings: vi.fn(() => Promise.resolve([])),
		tryAddBooking: vi.fn(() => Promise.resolve({ valid: true as const })),
	}
})

installJsdomDialog()

describe("PageBooking", () => {
	it("has no accessibility violations", async () => {
		// Dialog open, form alert showing, list and status region still mounted.
		// That is the tree where focus order, stacked dialogs, and live regions regress.
		vi.mocked(tryAddBooking).mockResolvedValueOnce({
			valid: false,
			errors: ["Date is in the past"],
		})
		mockGetBookings({
			bookings: [bookingOnMorning],
		})
		const { container } = renderWrapped({
			ui: <PageBooking />,
			withStore: true,
			isStrictMode: true,
		})

		await screen.findByText(bookingOnMorning.title ?? "")
		fireEvent.click(screen.getByRole("button", { name: buttonTextAddBooking }))
		const dialog = screen.getByRole("dialog", { name: modalTitleTextAdd })
		fillForm({
			container: dialog,
			submit: true,
			values: {
				[BOOKING_FORM_FIELDS.TITLE]: bookingOnEvening.title,
				[BOOKING_FORM_FIELDS.START]: bookingOnEvening.timeRange.start,
				[BOOKING_FORM_FIELDS.END]: bookingOnEvening.timeRange.end,
			},
		})
		await within(dialog).findByRole("alert")

		expect(await pageAxe(container)).toEqual([])
	})
})
