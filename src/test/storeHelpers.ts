import { getBookings } from "../domain/bookings"
import type { BookingInfo } from "../types/types"

export type MockGetBookingsProps =
	| { bookings: Array<BookingInfo> }
	| { promise: Promise<Array<BookingInfo>> }
	| { error: Error }

export function mockGetBookings(props: MockGetBookingsProps): void {
	if ("bookings" in props) {
		vi.mocked(getBookings).mockResolvedValueOnce(props.bookings)
	} else if ("promise" in props) {
		vi.mocked(getBookings).mockReturnValueOnce(props.promise)
	} else if ("error" in props) {
		vi.mocked(getBookings).mockRejectedValueOnce(props.error)
	}
}
