import type { Locator, Page } from "@playwright/test"

import type { BookingCreationInfo } from "../src/types/types"
import {
	BOOKING_FORM_FIELDS,
	bookingFormFieldLabels,
} from "../src/ui/BookingForm/constants"
import {
	buttonTextDelete,
	buttonTextEdit,
} from "../src/ui/BookingItem/constants"
import {
	activeDateLabelText,
	bookingModalTestId,
	buttonTextAddBooking,
	buttonTextCancelDelete,
	buttonTextConfirmDelete,
	deleteConfirmModalTestId,
	loadingText,
	noBookingsText,
} from "../src/ui/PageBooking/constants"

export async function goToBookingPage(page: Page): Promise<void> {
	await page.goto("./")
}

export function getLoadingText(page: Page): Locator {
	return page.getByText(loadingText)
}

export function getNoBookingsText(page: Page): Locator {
	return page.getByText(noBookingsText)
}

export function getBookingsList(page: Page): Locator {
	return page.getByRole("list")
}

export function getAddBookingButton(page: Page): Locator {
	return page.getByRole("button", { name: buttonTextAddBooking })
}

export function getBookingModal(page: Page): Locator {
	return page.getByTestId(bookingModalTestId)
}

export function getModalInputTitle(page: Page): Locator {
	return getBookingModal(page).getByRole("textbox", {
		name: bookingFormFieldLabels[BOOKING_FORM_FIELDS.TITLE],
	})
}

export function getModalInputDate(page: Page): Locator {
	return getBookingModal(page).getByRole("textbox", {
		name: bookingFormFieldLabels[BOOKING_FORM_FIELDS.DATE],
	})
}

export function getModalInputStart(page: Page): Locator {
	return getBookingModal(page).getByRole("textbox", {
		name: bookingFormFieldLabels[BOOKING_FORM_FIELDS.START],
	})
}

export function getModalInputEnd(page: Page): Locator {
	return getBookingModal(page).getByRole("textbox", {
		name: bookingFormFieldLabels[BOOKING_FORM_FIELDS.END],
	})
}

export function getModalSubmitButton(page: Page, label: string): Locator {
	return getBookingModal(page).getByRole("button", { name: label })
}

export function getBookingItem(page: Page, title: string): Locator {
	return page.getByRole("listitem").filter({ hasText: title })
}

export function getBookingItemEditButton(page: Page, title: string): Locator {
	return getBookingItem(page, title).getByRole("button", {
		name: buttonTextEdit,
	})
}

export function getBookingItemDeleteButton(page: Page, title: string): Locator {
	return getBookingItem(page, title).getByRole("button", {
		name: buttonTextDelete,
	})
}

export async function fillModal({
	page,
	info,
	label,
}: {
	page: Page
	info: Partial<BookingCreationInfo>
	label: string
}): Promise<void> {
	if (info.title !== undefined) {
		await getModalInputTitle(page).fill(info.title)
	}
	if (info.date !== undefined) {
		await getModalInputDate(page).fill(info.date)
	}
	if (info.start !== undefined) {
		await getModalInputStart(page).fill(info.start)
	}
	if (info.end !== undefined) {
		await getModalInputEnd(page).fill(info.end)
	}
	await getModalSubmitButton(page, label).click()
}

export async function setDate(page: Page, date: string): Promise<void> {
	await page.getByRole("textbox", { name: activeDateLabelText }).fill(date)
}

export function getDeleteConfirmModal(page: Page): Locator {
	return page.getByTestId(deleteConfirmModalTestId)
}

export function getDeleteConfirmButton(page: Page): Locator {
	return getDeleteConfirmModal(page).getByRole("button", {
		name: buttonTextConfirmDelete,
	})
}

export function getDeleteCancelButton(page: Page): Locator {
	return getDeleteConfirmModal(page).getByRole("button", {
		name: buttonTextCancelDelete,
	})
}
