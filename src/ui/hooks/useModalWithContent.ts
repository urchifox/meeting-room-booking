import { useState } from "react"

export function useModalWithContent<T>(initialContent: T): {
	open: (content: T) => void
	close: () => void
	isOpen: boolean
	content: T
} {
	const [isOpen, setIsModalOpen] = useState(false)
	const [content, setContent] = useState(initialContent)

	const open = (content: T) => {
		setContent(content)
		setIsModalOpen(true)
	}

	const close = () => {
		setIsModalOpen(false)
		setContent(initialContent)
	}

	return {
		open,
		close,
		isOpen,
		content,
	}
}
