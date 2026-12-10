// @vitest-environment happy-dom
import { fireEvent, screen } from "@testing-library/react"

import {
	closeModalByButton,
	renderWrapped,
	rerenderWrapped,
} from "../../test/uiHelpers"
import { Modal } from "./Modal"

function renderModal(
	props: {
		children?: React.ReactNode
		isOpen?: boolean
		onClose?: () => void
		title?: string
	} = {}
) {
	const {
		children = <p>Test content</p>,
		isOpen = false,
		onClose = vi.fn(),
		title,
	} = props

	const getUI = (isOpen: boolean) => (
		<Modal isOpen={isOpen} onClose={onClose} title={title}>
			{children}
		</Modal>
	)

	const renderResult = renderWrapped({
		ui: getUI(isOpen),
	})

	const rerender = (isOpen: boolean) => {
		rerenderWrapped({
			renderResult,
			ui: getUI(isOpen),
		})
	}

	return { renderResult, onClose, isOpen, rerender }
}

function getDialog() {
	const dialog = screen.getByRole("dialog", { hidden: true })

	if (!(dialog instanceof HTMLDialogElement)) {
		throw new Error("Dialog not found")
	}

	return dialog
}

describe("Modal", () => {
	it("renders correctly", () => {
		const { renderResult } = renderModal()
		expect(renderResult.container).toMatchSnapshot()
	})

	it("closes when isOpen is false", () => {
		const { rerender, onClose } = renderModal({ isOpen: true })
		const dialog = getDialog()

		expect(dialog.open).toBe(true)

		rerender(false)

		expect(dialog.open).toBe(false)
		expect(onClose).not.toHaveBeenCalled()
	})

	it("opens when isOpen is true", () => {
		const { rerender, onClose } = renderModal({ isOpen: false })
		const dialog = getDialog()

		expect(dialog.open).toBe(false)

		rerender(true)

		expect(dialog.open).toBe(true)
		expect(onClose).not.toHaveBeenCalled()
	})

	it("calls onClose when close button is clicked", () => {
		const { renderResult, onClose } = renderModal({ isOpen: true })

		closeModalByButton(renderResult.container)

		expect(onClose).toHaveBeenCalledTimes(1)
	})

	it("calls onClose when Escape is pressed", () => {
		const { onClose } = renderModal({ isOpen: true })
		const dialog = getDialog()

		fireEvent.keyDown(dialog, { key: "Escape" })

		expect(dialog.open).toBe(false)
		expect(onClose).toHaveBeenCalledTimes(1)
	})

	it("names an open dialog from its title", () => {
		const title = "Add Booking"
		renderModal({ isOpen: true, title })

		expect(screen.getByRole("dialog", { name: title })).toBeInTheDocument()
		expect(getDialog()).not.toHaveAttribute("inert")
	})

	it("hides a closed dialog from the accessibility tree", () => {
		const title = "Add Booking"
		renderModal({ isOpen: false, title })

		expect(getDialog()).toHaveAttribute("inert")
		expect(getDialog()).not.toHaveAttribute("aria-labelledby")
		expect(
			screen.queryByRole("heading", { name: title })
		).not.toBeInTheDocument()
	})

	it.each([
		<>
			<label htmlFor="booking-title">Title</label>
			<input id="booking-title" />
		</>,
		<p>Test content</p>,
	])("focuses the dialog when opened", (children) => {
		const { rerender } = renderModal({
			isOpen: false,
			title: "Add Booking",
			children,
		})

		rerender(true)

		expect(getDialog()).toHaveFocus()
	})
})
