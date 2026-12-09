import closeIcon from "./close.svg"

import { type ReactElement, useLayoutEffect, useRef } from "react"

import { Button } from "../Button/Button"

export function Modal({
	children,
	testId,
	isOpen,
	onClose,
	title,
}: {
	children: React.ReactNode
	testId?: string
	isOpen: boolean
	onClose: () => void
	title?: string
}): ReactElement {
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
			className="m-auto w-[calc(100%-var(--spacing)*3)] max-w-210 rounded-l border border-line bg-surface p-5 shadow-xl backdrop:bg-shadow/40"
			onClose={onDialogClose}
			onKeyDown={onDialogKeyDown}
			data-testid={testId}
		>
			<div className="mb-5 grid grid-cols-[1fr_auto] items-center gap-3">
				{title !== undefined && title !== "" && (
					<h2 className="col-1 row-1 text-l font-bold text-accent">{title}</h2>
				)}
				<Button
					className="col-2 row-1"
					iconUrl={closeIcon}
					label="Close"
					onClick={() => {
						dialogRef.current?.close()
					}}
					appearance="noBg"
				/>
			</div>
			{children}
		</dialog>
	)
}
