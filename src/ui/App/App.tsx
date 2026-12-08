import type { ReactElement } from "react"

import { PageBooking } from "../PageBooking/PageBooking"

export function App(): ReactElement {
	return (
		<div className="flex min-h-dvh flex-col">
			<PageBooking />
		</div>
	)
}
