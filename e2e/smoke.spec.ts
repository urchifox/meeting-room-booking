import { expect, test } from "@playwright/test"

test("booking page loads", async ({ page }) => {
	await page.goto("./")

	await expect(page).toHaveTitle("Book a meeting room")
	await expect(
		page.getByRole("heading", { name: "Book a meeting room" })
	).toBeVisible()
	await expect(page.getByRole("button", { name: "Add Booking" })).toBeVisible()
})
