import { getToday } from "../domain/date"
import type { BookingInfo } from "../types/types"

export const seedBookings: Array<BookingInfo> = [
	{
		id: "1",
		date: getToday(),
		timeRange: { start: "10:00", end: "11:00" },
		title: "Meeting with John",
	},
	{
		id: "2",
		date: getToday(),
		timeRange: { start: "11:00", end: "12:00" },
		title: "Meeting with Jane, John and Jim, topic: Project X",
	},
	{
		id: "3",
		date: getToday(),
		timeRange: { start: "13:00", end: "14:00" },
	},
]
