import { useEffect, useRef } from "react"

export function useModal(isOpen: boolean) {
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

	return { dialogRef }
}
