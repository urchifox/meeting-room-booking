import axe from "axe-core"

// jsx-a11y only sees source. These checks run on the rendered page, so the
// PageBooking smoke test fails when focus order, stacked dialogs, or live
// regions regress. `region` stays off because the audited tree is the page
// section. `color-contrast` stays off because jsdom cannot measure it.

const tabbableSelector =
	"a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]"

function closedDialogsStayOutOfTabOrder(section: Element): boolean {
	const dialogs = section.querySelectorAll("dialog")

	for (const dialog of dialogs) {
		if (!(dialog instanceof HTMLDialogElement) || dialog.open) {
			continue
		}

		const tabbable = dialog.querySelectorAll(tabbableSelector)
		for (const element of tabbable) {
			if (element.closest("[inert]") !== null) {
				continue
			}
			const tabindex = element.getAttribute("tabindex")
			if (tabindex !== null && Number(tabindex) < 0) {
				continue
			}
			return false
		}
	}

	return true
}

function atMostOneOpenDialog(section: Element): boolean {
	return section.querySelectorAll("dialog[open]:not([inert])").length <= 1
}

function hasPoliteLiveRegion(section: Element): boolean {
	const regions = section.querySelectorAll(
		'[role="status"][aria-live="polite"]'
	)
	const region = regions.item(0)
	if (regions.length !== 1 || region === null) {
		return false
	}

	return region.closest("dialog, [inert]") === null
}

function openDialogHasAlert(section: Element): boolean {
	const alerts = section.querySelectorAll('[role="alert"]')
	const alert = alerts.item(0)
	if (alerts.length !== 1 || alert === null) {
		return false
	}

	const dialog = alert.closest("dialog")
	return (
		dialog instanceof HTMLDialogElement &&
		dialog.open &&
		!dialog.hasAttribute("inert")
	)
}

const pageSpec = {
	checks: [
		{
			id: "closed-dialogs-stay-out-of-tab-order",
			evaluate: closedDialogsStayOutOfTabOrder,
			metadata: {
				impact: "serious",
				messages: {
					pass: "Closed dialogs are out of the tab order",
					fail: "A closed dialog still has controls in the tab order. Hide it with inert, or do not render those controls.",
				},
			},
		},
		{
			id: "at-most-one-open-dialog",
			evaluate: atMostOneOpenDialog,
			metadata: {
				impact: "serious",
				messages: {
					pass: "At most one dialog is open",
					fail: "More than one dialog is open. Stacked dialogs leave two focus sequences.",
				},
			},
		},
		{
			id: "has-polite-live-region",
			evaluate: hasPoliteLiveRegion,
			metadata: {
				impact: "serious",
				messages: {
					pass: "List updates have one polite live region outside any dialog",
					fail: 'List updates need one role="status" aria-live="polite" region outside any dialog.',
				},
			},
		},
		{
			id: "open-dialog-has-alert",
			evaluate: openDialogHasAlert,
			metadata: {
				impact: "serious",
				messages: {
					pass: "The open dialog announces its error with an alert",
					fail: 'Form errors need one role="alert" inside the open dialog.',
				},
			},
		},
	],
	rules: [
		{
			id: "closed-dialog-focus-order",
			selector: "section",
			any: ["closed-dialogs-stay-out-of-tab-order"],
			tags: ["cat.keyboard", "best-practice"],
			metadata: {
				description:
					"Ensures a closed dialog does not leave controls in the tab order",
				help: "Closed dialogs must be out of the tab order",
				helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html",
			},
		},
		{
			id: "no-stacked-dialogs",
			selector: "section",
			any: ["at-most-one-open-dialog"],
			tags: ["cat.keyboard", "best-practice"],
			metadata: {
				description: "Ensures modal dialogs are not stacked",
				help: "Only one dialog may be open",
				helpUrl: "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
			},
		},
		{
			id: "polite-live-region",
			selector: "section",
			any: ["has-polite-live-region"],
			tags: ["cat.aria", "best-practice"],
			metadata: {
				description:
					"Ensures list updates are announced from one polite live region",
				help: "The page needs one polite status live region outside dialogs",
				helpUrl:
					"https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html",
			},
		},
		{
			id: "dialog-alert-live-region",
			selector: "section",
			any: ["open-dialog-has-alert"],
			tags: ["cat.aria", "best-practice"],
			metadata: {
				description:
					"Ensures the open dialog announces form errors with an alert",
				help: "Form errors must be an alert inside the open dialog",
				helpUrl:
					"https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html",
			},
		},
	],
} satisfies axe.Spec

axe.configure(pageSpec)

const runOptions: axe.RunOptions = {
	rules: {
		region: { enabled: false },
		"color-contrast": { enabled: false },
		"focus-order-semantics": { enabled: true },
	},
}

export async function pageAxe(element: Element): Promise<Array<string>> {
	const results = await axe.run(element, runOptions)

	return results.violations.map((violation) => {
		const where = violation.nodes
			.map((node) =>
				node.target
					.map((part) => (Array.isArray(part) ? part.join(" ") : part))
					.join(" ")
			)
			.join("; ")
		return `${violation.id}: ${violation.help} (${where})`
	})
}
