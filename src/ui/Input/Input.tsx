import type { ComponentProps } from "react"

export function Input({ className = "", ...props }: ComponentProps<"input">) {
	return (
		<input
			className={`touch-target rounded-s border border-line bg-surface p-3 text-m text-ink ${className}`}
			{...props}
		/>
	)
}
