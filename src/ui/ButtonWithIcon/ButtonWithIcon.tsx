import type { CSSProperties, ComponentProps } from "react"
import clsx from "clsx"

type Appearance = "icon" | "outlined" | "solid"

const appearanceStyles: Record<Appearance, { button: string; icon: string }> = {
	icon: {
		button: clsx(
			"bg-transparent shadow-[0_0_5px_5px_transparent] transition-[background-color,box-shadow]",
			"hover:bg-tint hover:shadow-[0_0_5px_5px_var(--color-tint)]",
			"active:bg-tint-active active:shadow-[0_0_5px_5px_var(--color-tint-active)]",
			"disabled:bg-transparent disabled:shadow-none"
		),
		icon: clsx(
			"bg-accent p-[4px] md:p-0",
			"group-hover:bg-hover",
			"group-active:bg-active",
			"group-disabled:bg-disabled-text"
		),
	},
	outlined: {
		button: clsx(
			"border-3 border-accent",
			"transition-colors",
			"hover:border-hover hover:bg-tint",
			"active:border-active active:bg-tint-active",
			"disabled:border-disabled-text disabled:bg-disabled"
		),
		icon: clsx(
			"bg-accent p-[2px]",
			"group-hover:bg-hover",
			"group-active:bg-active",
			"group-disabled:bg-disabled-text"
		),
	},
	solid: {
		button: clsx(
			"bg-accent",
			"transition-colors",
			"hover:bg-hover",
			"active:bg-active",
			"disabled:bg-disabled"
		),
		icon: clsx("bg-surface p-[2px]", "group-disabled:bg-disabled-text"),
	},
}

export function ButtonWithIcon({
	iconUrl,
	label,
	className = "",
	appearance = "icon",
	...props
}: Omit<ComponentProps<"button">, "children" | "aria-label"> & {
	iconUrl: string
	label: string
	appearance?: Appearance
}) {
	return (
		<button
			className={clsx(
				appearanceStyles[appearance].button,
				"group relative h-8 touch-target w-8 grow-0 rounded-s",
				className
			)}
			aria-label={label}
			{...props}
		>
			<span
				className={clsx(
					appearanceStyles[appearance].icon,
					"transition-colors",
					"absolute inset-0",
					"mask-(--icon) mask-contain mask-center mask-no-repeat mask-origin-content"
				)}
				style={{ "--icon": `url("${iconUrl}")` } as CSSProperties}
			/>
		</button>
	)
}
