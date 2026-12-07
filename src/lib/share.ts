// Share link (anyone may have it: it only lets people take the quiz) and the private edit link.

export const shareUrl = (origin: string, id: string) => `${origin}/q/${id}`;

export const editUrl = (origin: string, id: string, editToken: string) =>
	`${origin}/q/${id}/edit?key=${encodeURIComponent(editToken)}`;

/** Copies text to the clipboard. Returns false if the browser refused (then let the user copy it by hand). */
export async function copyText(text: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		return false;
	}
}
