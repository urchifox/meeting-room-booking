export function getErrorMessage(error: unknown): string {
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
	return errorMessage
}
