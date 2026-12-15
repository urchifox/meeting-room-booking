import "./index.css"

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { Provider } from "react-redux"

import { store } from "./store/index.ts"
import { App } from "./ui/App/App"
import { getErrorMessage } from "./ui/utils/error"
import { StartupError } from "./ui/StartupError/StartupError.tsx"

const rootElement = document.getElementById("root")

if (rootElement === null) {
	throw new Error(
		'Root element not found. Add <div id="root"></div> to index.html.'
	)
}

async function enableMocking() {
	const { worker } = await import("./mocks/browser")
	return worker.start({
		serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
		onUnhandledRequest: "bypass",
	})
}

enableMocking()
	.then(() => {
		createRoot(rootElement).render(
			<StrictMode>
				<Provider store={store}>
					<App />
				</Provider>
			</StrictMode>
		)
	})
	.catch((error: unknown) => {
		createRoot(rootElement).render(
			<StrictMode>
				<StartupError message={getErrorMessage(error)} />
			</StrictMode>
		)
	})
