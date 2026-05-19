// @ts-nocheck
import { CustomEditor, type ExtensionAPI } from "@mariozechner/pi-coding-agent";

/**
 * Enables slash-command autocomplete anywhere in prompt editor,
 * not just at beginning of first line.
 *
 * Main use case:
 *   "do X /skill:a /skill:b"
 */
class SlashAnywhereAutocompleteProvider {
	constructor(private readonly baseProvider: any) {}

	private getSlashTokenContext(lines: string[], cursorLine: number, cursorCol: number) {
		const currentLine = lines[cursorLine] || "";
		const textBeforeCursor = currentLine.slice(0, cursorCol);
		const match = textBeforeCursor.match(/(^|[\s])(\/[^\s]*)$/);
		if (!match) return null;

		const slashToken = match[2];
		const tokenStart = cursorCol - slashToken.length;
		return {
			currentLine,
			textBeforeCursor,
			slashToken,
			tokenStart,
		};
	}

	async getSuggestions(lines: string[], cursorLine: number, cursorCol: number, options: any) {
		const slash = this.getSlashTokenContext(lines, cursorLine, cursorCol);
		if (slash) {
			return await this.baseProvider.getSuggestions([slash.slashToken], 0, slash.slashToken.length, options);
		}

		return await this.baseProvider.getSuggestions(lines, cursorLine, cursorCol, options);
	}

	applyCompletion(lines: string[], cursorLine: number, cursorCol: number, item: any, prefix: string) {
		const slash = this.getSlashTokenContext(lines, cursorLine, cursorCol);
		if (slash && prefix.startsWith("/")) {
			const temp = this.baseProvider.applyCompletion([slash.slashToken], 0, slash.slashToken.length, item, prefix);
			const replacement = temp.lines[0] || slash.slashToken;
			const afterCursor = slash.currentLine.slice(cursorCol);
			const beforeToken = slash.currentLine.slice(0, slash.tokenStart);
			const nextLine = `${beforeToken}${replacement}${afterCursor}`;
			const nextLines = [...lines];
			nextLines[cursorLine] = nextLine;
			return {
				lines: nextLines,
				cursorLine,
				cursorCol: beforeToken.length + temp.cursorCol,
			};
		}

		return this.baseProvider.applyCompletion(lines, cursorLine, cursorCol, item, prefix);
	}
}

class SlashAnywhereEditor extends CustomEditor {
	private getTextBeforeCursor(): string {
		const currentLine = this.state.lines[this.state.cursorLine] || "";
		return currentLine.slice(0, this.state.cursorCol);
	}

	private getActiveSlashMatch(textBeforeCursor = this.getTextBeforeCursor()): RegExpMatchArray | null {
		return textBeforeCursor.match(/(?:^|[\s])\/[^\s]*$/);
	}

	private isSlashTokenBoundary(textBeforeCursor = this.getTextBeforeCursor()): boolean {
		return /(?:^|[\s])\/$/.test(textBeforeCursor);
	}

	setAutocompleteProvider(provider: any): void {
		super.setAutocompleteProvider(new SlashAnywhereAutocompleteProvider(provider));
	}

	private isSlashMenuAllowed(): boolean {
		return true;
	}

	private isAtStartOfMessage(): boolean {
		return this.isSlashTokenBoundary();
	}

	private isInSlashCommandContext(textBeforeCursor: string): boolean {
		return this.getActiveSlashMatch(textBeforeCursor) !== null;
	}

	private handleTabCompletion(): void {
		if (!this.autocompleteProvider) return;

		const textBeforeCursor = this.getTextBeforeCursor();
		if (this.getActiveSlashMatch(textBeforeCursor)) {
			this.handleSlashCommandCompletion();
			return;
		}

		this.forceFileAutocomplete(true);
	}
}

export default function slashAnywhere(pi: ExtensionAPI) {
	pi.on("session_start", async (_event, ctx) => {
		ctx.ui.setEditorComponent(
			(tui, theme, keybindings) => new SlashAnywhereEditor(tui, theme, keybindings),
		);
	});
}
