import type { BookingInfo } from "../types/types"

function getServerMessage(body: unknown, statusCode: number): string {
	if (typeof body === "object" && body !== null && "message" in body) {
		const { message } = body
		if (typeof message === "string" && message !== "") {
			return message
		}
	}

	return `HTTP ${String(statusCode)}`
}

async function request<T = unknown>({
	path,
	init,
}: {
	path: string
	init?: RequestInit
}): Promise<SuccessResponse<T> | NotFoundResponse | ConflictResponse> {
	const response = await fetch(`https://mrb-api${path}`, {
		...init,
		headers: { "Content-Type": "application/json" },
	})
	const statusCode = response.status
	const body = (await response.json().catch(() => null)) as unknown
	const message = getServerMessage(body, statusCode)

	switch (statusCode) {
		case 200: {
			if (body === null) {
				throw new Error("Response body is missing or not valid JSON")
			}
			return { statusCode, body: body as T }
		}
		case 404: {
			return { statusCode, message }
		}
		case 409: {
			return { statusCode, message }
		}
		default: {
			throw new Error(`Unexpected status ${String(statusCode)}: ${message}`)
		}
	}
}

type SuccessResponse<Body> = {
	statusCode: 200
	body: Body
}

type ErrorResponse<T extends number = number> = {
	statusCode: T
	message: string
}

type NotFoundResponse = ErrorResponse<404>

type ConflictResponse = ErrorResponse<409>

const BOOKINGS_PATH = "/bookings"

export const getBookingsFromServer = async (
	date: string
): Promise<SuccessResponse<Array<BookingInfo>>> => {
	const response = await request<Array<BookingInfo>>({
		path: `${BOOKINGS_PATH}?date=${date}`,
	})

	if (response.statusCode === 200) {
		return response
	}

	throw new Error(response.message)
}

export const addBookingToServer = async (
	booking: BookingInfo
): Promise<SuccessResponse<BookingInfo> | ConflictResponse> => {
	const response = await request<BookingInfo>({
		path: BOOKINGS_PATH,
		init: { method: "POST", body: JSON.stringify(booking) },
	})

	if (response.statusCode === 200 || response.statusCode === 409) {
		return response
	}

	throw new Error(response.message)
}

export const updateBookingOnServer = async (
	booking: BookingInfo
): Promise<SuccessResponse<BookingInfo> | NotFoundResponse> => {
	const response = await request<BookingInfo>({
		path: BOOKINGS_PATH,
		init: { method: "PUT", body: JSON.stringify(booking) },
	})

	if (response.statusCode === 200 || response.statusCode === 404) {
		return response
	}

	throw new Error(response.message)
}

export const deleteBookingFromServer = async (
	id: string
): Promise<{ statusCode: 200 } | NotFoundResponse> => {
	const response = await request<void>({
		path: BOOKINGS_PATH,
		init: { method: "DELETE", body: JSON.stringify(id) },
	})

	if (response.statusCode === 200) {
		return { statusCode: 200 }
	}

	if (response.statusCode === 404) {
		return response
	}

	throw new Error(response.message)
}
