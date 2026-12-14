import deleteIcon from "./delete.svg"
import editIcon from "./edit.svg"

import type { ReactElement } from "react"

import { selectIsMutationPending } from "../../store/bookings"
import type { BookingInfo } from "../../types/types"
import { Button } from "../Button/Button"
import { useAppSelector } from "../hooks/store"

export const buttonTextDelete = "Delete"
export const buttonTextEdit = "Edit"
export const bookingItemTestIdPrefix = "booking-"

export function BookingItem({
	booking,
	onDeleteClick,
	onEditClick,
}: {
	booking: BookingInfo
	onDeleteClick: (booking: BookingInfo) => void
	onEditClick: (booking: BookingInfo) => void
}): ReactElement {
	const isMutationPending = useAppSelector(selectIsMutationPending)
	return (
		<li
			className="grid grid-cols-[1fr_auto] grid-rows-[auto_auto] items-center gap-x-6 gap-y-2 rounded-m border border-line bg-surface p-5 sm:grid-cols-[auto_1fr_auto] sm:grid-rows-[auto] sm:flex-nowrap"
			data-testid={`${bookingItemTestIdPrefix}${booking.id}`}
		>
			<p className="col-1 row-1 text-m text-muted tabular-nums">
				<span>{booking.timeRange.start}</span>–
				<span>{booking.timeRange.end}</span>
			</p>

			<p
				className={`col-1 row-2 text-l font-medium text-balance sm:col-2 sm:row-1 ${booking.title === undefined ? "text-muted" : ""}`}
			>
				{booking.title ?? "No name"}
			</p>

			<div className="col-2 row-span-full ml-auto flex flex-col justify-between gap-3 self-stretch sm:col-3 sm:row-1 sm:flex-row sm:self-center">
				<Button
					iconUrl={editIcon}
					label={buttonTextEdit}
					onClick={() => onEditClick(booking)}
					disabled={isMutationPending}
					appearance="noBg"
				/>
				<Button
					iconUrl={deleteIcon}
					label={buttonTextDelete}
					onClick={() => onDeleteClick(booking)}
					disabled={isMutationPending}
					appearance="noBg"
				/>
			</div>
		</li>
	)
}
