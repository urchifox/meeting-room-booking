import { useState } from "react"

export function useErrorModal() {
	const [errorMessage, setErrorMessage] = useState("")
	const [isErrorModalOpen, setIsErrorModalOpen] = useState(false)

	const showErrorModal = (error: unknown) => {
		let errorMessage = "Unknown error"
		if (Array.isArray(error)) {
			errorMessage = error.join("\n")
		} else if (typeof error === "string") {
			errorMessage = error
		} else if (
			typeof error === "object" &&
			error !== null &&
			"name" in error &&
			typeof error.name === "string"
		) {
			errorMessage = error.name
		}
		setErrorMessage(errorMessage)
		setIsErrorModalOpen(true)
	}

	const closeErrorModal = () => {
		setIsErrorModalOpen(false)
	}

	return { showErrorModal, errorMessage, isErrorModalOpen, closeErrorModal }
}
