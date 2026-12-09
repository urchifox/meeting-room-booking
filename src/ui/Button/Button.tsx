import clsx from "clsx"
import type { CSSProperties, ComponentProps, ReactElement } from "react"

type Appearance = "noBg" | "outlined" | "solid"

const appearanceStyles: Record<
	Appearance,
	{ button: string; icon: string; text: string }
> = {
	noBg: {
		button: clsx(
			"bg-transparent transition-colors",
			"hover:bg-tint",
			"active:bg-tint-active",
			"disabled:bg-transparent"
		),
		icon: clsx(
			"bg-accent",
			"group-hover:bg-hover",
			"group-active:bg-active",
			"group-disabled:bg-disabled-text"
		),
		text: clsx(
			"text-accent",
			"group-hover:text-hover",
			"group-active:text-active",
			"group-disabled:text-disabled-text"
		),
	},
	outlined: {
		button: clsx(
			"shadow-[inset_0_0_0px_2px_var(--color-accent)]",
			"transition-[background-color,box-shadow,color]",
			"hover:bg-tint hover:shadow-[inset_0_0_0px_2px_var(--color-hover)]",
			"active:bg-tint-active active:shadow-[inset_0_0_0px_2px_var(--color-active)]",
			"disabled:bg-disabled disabled:shadow-[inset_0_0_0px_2px_var(--color-disabled-text)]"
		),
		icon: clsx(
			"bg-accent",
			"group-hover:bg-hover",
			"group-active:bg-active",
			"group-disabled:bg-disabled-text"
		),
		text: clsx(
			"text-accent",
			"group-hover:text-hover",
			"group-active:text-active",
			"group-disabled:text-disabled-text"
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
		icon: clsx("bg-surface", "group-disabled:bg-disabled-text"),
		text: clsx("text-surface", "group-disabled:text-disabled-text"),
	},
}

type ButtonProps = Omit<ComponentProps<"button">, "children" | "aria-label"> &
	(
		| { iconUrl: string; label: string; text?: never }
		| { text: string; iconUrl?: string; label?: never }
	) & { appearance: Appearance }

export function Button({
	iconUrl,
	text,
	label,
	className = "",
	appearance,
	...props
}: ButtonProps): ReactElement {
	const styles = appearanceStyles[appearance]
	const iconOnly = text === undefined

	return (
		<button
			className={clsx(
				styles.button,
				"group flex touch-target grow-0 items-center justify-center gap-2",
				iconOnly ? "rounded-s" : "rounded-m",
				appearance === "noBg" || iconOnly ? "p-2 md:p-1" : "px-9 py-3",
				className
			)}
			aria-label={iconOnly ? label : undefined}
			{...props}
		>
			{iconUrl !== undefined && (
				<span
					className={clsx(
						styles.icon,
						"mask-(--icon) mask-contain mask-center mask-no-repeat mask-origin-content",
						"shrink-0 grow-0 transition-colors",
						iconOnly ? "size-8" : "size-[1.3em]"
					)}
					style={{ "--icon": `url("${iconUrl}")` } as CSSProperties}
				/>
			)}
			{text !== undefined && (
				<span
					className={clsx(styles.text, "text-m font-bold transition-colors")}
				>
					{text}
				</span>
			)}
		</button>
	)
}
