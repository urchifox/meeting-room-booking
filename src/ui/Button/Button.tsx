import styles from "./Button.module.css"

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
			className={styles.button}
			type={type}
			onClick={onClick}
			disabled={disabled}
		>
			{children}
		</button>
	)
}
