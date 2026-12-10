import closeIcon from "./close.svg"

import { type ReactElement, useId, useLayoutEffect, useRef } from "react"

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
	const titleId = useId()
	const hasTitle = title !== undefined && title !== ""

	useLayoutEffect(() => {
		const dialog = dialogRef.current
		if (dialog === null) {
			return
		}

		if (isOpen) {
			if (!dialog.open) {
				dialog.inert = false
				dialog.showModal()
				dialog.focus()
			}
			return
		}

		if (dialog.open) {
			dialog.close()
			dialog.inert = true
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
			aria-labelledby={isOpen && hasTitle ? titleId : undefined}
			className="m-auto w-[calc(100%-var(--spacing)*3)] max-w-210 rounded-l border border-line bg-surface p-5 shadow-xl backdrop:bg-shadow/40"
			inert={!isOpen}
			onClose={onDialogClose}
			onKeyDown={onDialogKeyDown}
			tabIndex={-1}
			data-testid={testId}
		>
			{isOpen && (
				<div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-5">
					{hasTitle && (
						<h2
							id={titleId}
							className="col-1 row-1 text-l font-bold text-accent"
						>
							{title}
						</h2>
					)}
					<div className="col-span-full row-2">{children}</div>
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
			)}
		</dialog>
	)
}
