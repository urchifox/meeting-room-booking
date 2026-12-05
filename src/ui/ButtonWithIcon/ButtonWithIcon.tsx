import type { CSSProperties, ComponentProps } from "react"

export function ButtonWithIcon({
	iconUrl,
	label,
	className = "",
	style,
	appearance = "icon",

	...props
}: Omit<ComponentProps<"button">, "children" | "aria-label"> & {
	iconUrl: string
	label: string
	appearance?: "icon" | "solid" | "outlined"
}) {
	return (
		<button
			className={`relative h-8 touch-target w-8 grow-0 rounded-s ${appearance === "outlined" ? "border-3 border-accent" : ""} ${appearance === "solid" ? "bg-accent" : ""} ${className} `}
			style={{ ...style, "--icon": `url(${iconUrl})` } as CSSProperties}
			aria-label={label}
			{...props}
		>
			<span
				className={`absolute inset-0 bg-${appearance === "solid" ? "surface" : "accent"} mask-(--icon) mask-contain mask-center mask-no-repeat mask-origin-content ${appearance === "outlined" ? "p-[4px]" : "p-[4px]"} md:p-0`}
			/>
		</button>
	)
}
