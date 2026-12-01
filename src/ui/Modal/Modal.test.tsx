// @vitest-environment happy-dom
import { fireEvent, type RenderResult } from "@testing-library/react"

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
	} = {}
) {
	const {
		children = <p>Test content</p>,
		isOpen = false,
		onClose = vi.fn(),
	} = props

	const getUI = (isOpen: boolean) => (
		<Modal isOpen={isOpen} onClose={onClose}>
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

function getDialog(renderResult: RenderResult) {
	const dialog = renderResult.container.querySelector("dialog")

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
		const { renderResult, rerender, onClose } = renderModal({ isOpen: true })
		const dialog = getDialog(renderResult)

		expect(dialog.open).toBe(true)

		rerender(false)

		expect(dialog.open).toBe(false)
		expect(onClose).not.toHaveBeenCalled()
	})

	it("opens when isOpen is true", () => {
		const { renderResult, rerender, onClose } = renderModal({ isOpen: false })
		const dialog = getDialog(renderResult)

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
		const { renderResult, onClose } = renderModal({ isOpen: true })
		const dialog = getDialog(renderResult)

		fireEvent.keyDown(dialog, { key: "Escape" })

		expect(dialog.open).toBe(false)
		expect(onClose).toHaveBeenCalledTimes(1)
	})
})
