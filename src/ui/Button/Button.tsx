import type { ComponentProps } from "react"

export function Button({ className = "", ...props }: ComponentProps<"button">) {
	return (
		<button
			className={`rounded-m bg-accent p-s text-m font-bold text-surface ${className}`}
			{...props}
		></button>
	)
}
