import styles from "./Modal.module.css"

import { useLayoutEffect, useRef } from "react"

import { Button } from "../Button/Button"

export function Modal({
	children,
	testId,
	isOpen,
	onClose,
}: {
	children: React.ReactNode
	testId?: string
	isOpen: boolean
	onClose: () => void
}) {
	const dialogRef = useRef<HTMLDialogElement>(null)

	useLayoutEffect(() => {
		const dialog = dialogRef.current
		if (dialog === null) {
			return
		}

		if (isOpen) {
			if (!dialog.open) {
				dialog.showModal()
			}
		} else if (dialog.open) {
			dialog.close()
		}
	}, [isOpen])

	const onDialogClose = () => {
		if (isOpen) {
			onClose()
		}
	}

	const onDialogKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
		if (event.key !== "Escape") {
			return
		}

		event.preventDefault()
		dialogRef.current?.close()
	}

	return (
		<dialog
			ref={dialogRef}
			className={styles.modal}
			onClose={onDialogClose}
			onKeyDown={onDialogKeyDown}
			data-testid={testId}
		>
			{children}
			<Button
				onClick={() => {
					dialogRef.current?.close()
				}}
			>
				Close
			</Button>
		</dialog>
	)
}
