import type { ValidationResult } from "./types"

export function isServerErrorResult(result: ValidationResult): result is {
	valid: false
	errors: Array<string>
	isServerError: true
} {
	return !result.valid && result.isServerError === true
}
