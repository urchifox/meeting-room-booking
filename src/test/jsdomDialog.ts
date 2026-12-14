// jsdom's dialog element reflects `open` and does not implement showModal or close.
export function installJsdomDialog(): void {
	const prototype = HTMLDialogElement.prototype
	if (typeof prototype.showModal === "function") {
		return
	}

	prototype.showModal = function showModal(this: HTMLDialogElement): void {
		this.open = true
	}
	prototype.close = function close(this: HTMLDialogElement): void {
		const wasOpen = this.open
		this.open = false
		if (wasOpen) {
			this.dispatchEvent(new Event("close"))
		}
	}
}
