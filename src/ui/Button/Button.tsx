export function Button({
	children,
	onClick,
	disabled,
	type = "button",
}: {
	type?: "button" | "submit" | "reset"
	children: React.ReactNode
	onClick?: () => void
	disabled?: boolean
}) {
	return (
		<button
			className="rounded-m bg-accent p-s text-m font-bold text-surface"
			type={type}
			onClick={onClick}
			disabled={disabled}
		>
			{children}
		</button>
	)
}
