import styles from "./Modal.module.css"

import { Button } from "../Button/Button"
import { useRef, useEffect } from "react"

export function Modal({
	children,
	isOpen,
	onClose,
}: {
	children: React.ReactNode
	isOpen: boolean
	onClose: () => void
}) {
	const dialogRef = useRef<HTMLDialogElement>(null)

	useEffect(() => {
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

	return (
		<dialog ref={dialogRef} className={styles.modal} onClose={onClose}>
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
