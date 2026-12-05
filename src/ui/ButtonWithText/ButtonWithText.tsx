import type { ComponentProps } from "react"

export function ButtonWithText({
	text,
	className = "",
	...props
}: Omit<ComponentProps<"button">, "children"> & { text: string }) {
	return (
		<button
			className={`touch-target grow-0 rounded-m bg-accent px-9 py-3 text-m font-bold text-surface ${className}`}
			{...props}
		>
			{text}
		</button>
	)
}
