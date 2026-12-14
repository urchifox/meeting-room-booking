import clsx from "clsx"
import type { ComponentProps, ReactElement } from "react"

export function Input({
	className = "",
	...props
}: ComponentProps<"input">): ReactElement {
	return (
		<input
			className={clsx(
				"touch-target rounded-s border border-line bg-surface p-3 text-m text-ink",
				"transition-colors",
				"hover:border-hover",
				"active:border-active",
				"disabled:border-disabled disabled:bg-disabled disabled:text-disabled-text",
				"user-invalid:border-danger aria-invalid:border-danger",
				className
			)}
			{...props}
		/>
	)
}
