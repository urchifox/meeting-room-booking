import { render } from "@testing-library/react"
import { type ReactElement, StrictMode } from "react"
import { Provider } from "react-redux"

import { store } from "../store"

type RenderWrappedProps = {
	ui: ReactElement
	isStrictMode?: boolean
	withStore?: boolean
}

export function renderWrapped(props: RenderWrappedProps) {
	const content = getContent(props)

	return render(content)
}

export function rerenderWrapped(
	props: RenderWrappedProps & {
		renderResult: ReturnType<typeof render>
	}
) {
	const content = getContent(props)

	return props.renderResult.rerender(content)
}

function getContent({ ui, isStrictMode, withStore }: RenderWrappedProps) {
	let component = ui

	if (withStore) {
		component = <Provider store={store}>{ui}</Provider>
	}
	if (isStrictMode) {
		component = <StrictMode>{component}</StrictMode>
	}

	return component
}
