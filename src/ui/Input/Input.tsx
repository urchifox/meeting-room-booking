import type { ComponentProps } from "react"

export function Input({ className = "", ...props }: ComponentProps<"input">) {
	return (
		<input
			className={`rounded-m border border-line bg-surface p-s text-center text-m text-ink ${className}`}
			{...props}
		/>
	)
}
