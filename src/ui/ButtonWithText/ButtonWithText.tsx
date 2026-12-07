import clsx from "clsx"
import type { ComponentProps } from "react"

export function ButtonWithText({
	text,
	className = "",
	...props
}: Omit<ComponentProps<"button">, "children"> & { text: string }) {
	return (
		<button
			className={clsx(
				"group touch-target grow-0 rounded-m bg-accent px-9 py-3 text-m font-bold text-surface",
				"transition-colors",
				"hover:bg-hover",
				"active:bg-active",
				"disabled:bg-disabled disabled:text-disabled-text",
				className
			)}
			{...props}
		>
			{text}
		</button>
	)
}
