import styles from "./Modal.module.css"

import { Button } from "../Button/Button"
import { useModal } from "../hooks/useModal"

export function Modal({
	children,
	isOpen,
	onClose,
}: {
	children: React.ReactNode
	isOpen: boolean
	onClose: () => void
}) {
	const { dialogRef } = useModal(isOpen)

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
