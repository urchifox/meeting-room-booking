export function getErrorMessage(error: unknown): string {
	let errorMessage = "Unknown error"
	if (Array.isArray(error)) {
		errorMessage = error.join("\n")
	} else if (typeof error === "string") {
		errorMessage = error
	} else if (
		typeof error === "object" &&
		error !== null &&
		"message" in error &&
		typeof error.message === "string"
	) {
		errorMessage = error.message
	}
	return errorMessage
}

function isStringArray(error: unknown): error is Array<string> {
	return Array.isArray(error) && error.every((item) => typeof item === "string")
}

export function getErrorMessagesArray(error: unknown): Array<string> {
	if (isStringArray(error) && error.length > 0) {
		return error
	}
	if (typeof error === "string" && error !== "") {
		return [error]
	}

	const message = getErrorMessage(error)
	return [message === "" ? "Unknown error" : message]
}
