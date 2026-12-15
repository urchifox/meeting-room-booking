import type { ReactElement } from "react"

import { Button } from "../Button/Button"

export function StartupError({ message }: { message: string }): ReactElement {
	return (
		<div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-canvas px-3 py-6 text-center text-ink">
			<p className="max-w-120 text-l whitespace-pre-line text-muted">
				{message}
			</p>
			<Button
				appearance="solid"
				text="Reload"
				onClick={() => {
					window.location.reload()
				}}
			/>
		</div>
	)
}
