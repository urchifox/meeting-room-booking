import { expect, test } from "@playwright/test"
import {
	mockedToday,
	mockedCurrentTime,
	mockedTomorrow,
} from "../src/test/mocks"
import {
	buttonTextAdd,
	buttonTextUpdate,
} from "../src/ui/BookingForm/constants"
import {
	fillModal,
	getAddBookingButton,
	getBookingItemDeleteButton,
	getBookingItemEditButton,
	getBookingModal,
	getBookingsList,
	getBookingItem,
	getDeleteCancelButton,
	getDeleteConfirmButton,
	getDeleteConfirmModal,
	getNoBookingsText,
	goToBookingPage,
	setDate,
} from "./PageBookingHelpers"

test.beforeEach(async ({ page }) => {
	await page.clock.install({
		time: new Date(`${mockedToday}T${mockedCurrentTime}:00`),
	})
})

test.describe("booking page", () => {
	test("change date", async ({ page }) => {
		await goToBookingPage(page)

		await expect(getBookingsList(page)).toBeVisible()
		
		await setDate(page, mockedTomorrow)
		await expect(getBookingsList(page)).toBeHidden()
		await expect(getNoBookingsText(page)).toBeVisible()

		await setDate(page, mockedToday)
		await expect(getBookingsList(page)).toBeVisible()
	})

	test.describe("add booking", () => {
		test("add booking for today", async ({ page }) => {
			await goToBookingPage(page)

			await expect(getBookingsList(page)).toBeVisible()

			await getAddBookingButton(page).click()
			await expect(getBookingModal(page)).toBeVisible()

			await fillModal({
				page,
				info: { start: "16:00", end: "17:00" },
				label: buttonTextAdd,
			})

			await expect(getBookingModal(page)).toBeHidden()
			await expect(getBookingItem(page, "16:00–17:00")).toBeVisible()
		})

		test("add booking for tomorrow", async ({ page }) => {
			await goToBookingPage(page)

			await expect(getBookingsList(page)).toBeVisible()

			await getAddBookingButton(page).click()
			await expect(getBookingModal(page)).toBeVisible()

			await fillModal({
				page,
				info: {
					title: "Tomorrow booking",
					date: mockedTomorrow,
					start: "16:00",
					end: "17:00",
				},
				label: buttonTextAdd,
			})

			await expect(getBookingModal(page)).toBeHidden()
			await expect(getBookingItem(page, "Tomorrow booking")).toBeHidden()
			await setDate(page, mockedTomorrow)
			await expect(getBookingItem(page, "Tomorrow booking")).toBeVisible()
		})
	})

	test.describe("edit booking", () => {
		test("edit booking by changing the title", async ({ page }) => {
			await goToBookingPage(page)
			await getBookingItemEditButton(page, "Meeting with John").click()

			await expect(getBookingModal(page)).toBeVisible()
			await fillModal({
				page,
				info: {
					title: "Meeting with Mike and John",
				},
				label: buttonTextUpdate,
			})

			await expect(getBookingModal(page)).toBeHidden()
			await expect(getBookingItem(page, "Meeting with John")).toBeHidden()
			await expect(
				getBookingItem(page, "Meeting with Mike and John")
			).toBeVisible()
		})

		test("edit booking by changing the date", async ({ page }) => {
			await goToBookingPage(page)
			await getBookingItemEditButton(page, "Meeting with John").click()

			await expect(getBookingModal(page)).toBeVisible()
			await fillModal({
				page,
				info: {
					date: mockedTomorrow,
				},
				label: buttonTextUpdate,
			})

			await expect(getBookingModal(page)).toBeHidden()
			await expect(getBookingItem(page, "Meeting with John")).toBeHidden()
			await setDate(page, mockedTomorrow)
			await expect(getBookingItem(page, "Meeting with John")).toBeVisible()
		})
	})

	test.describe("delete booking", () => {
		test("delete booking when confirmed", async ({ page }) => {
			await goToBookingPage(page)
			await getBookingItemDeleteButton(page, "Meeting with John").click()

			await expect(getDeleteConfirmModal(page)).toBeVisible()
			await getDeleteConfirmButton(page).click()

			await expect(getDeleteConfirmModal(page)).toBeHidden()
			await expect(getBookingItem(page, "Meeting with John")).toBeHidden()
		})

		test("do not delete booking when cancelled", async ({ page }) => {
			await goToBookingPage(page)
			await getBookingItemDeleteButton(page, "Meeting with John").click()

			await expect(getDeleteConfirmModal(page)).toBeVisible()
			await getDeleteCancelButton(page).click()

			await expect(getDeleteConfirmModal(page)).toBeHidden()
			await expect(getBookingItem(page, "Meeting with John")).toBeVisible()
		})
	})
})
