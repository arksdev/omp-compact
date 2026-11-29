import type {
	ExtensionRender,
	ExtensionTheme,
	ExtensionUiHost,
} from "@oh-my-pi/pi-coding-agent";

import {
	DEFAULT_DISPLAY_CYCLE_KEY,
	validateDisplayCycleKey,
} from "./display-cycle";
import type { UiNode } from "@oh-my-pi/pi-tui";
import type { Painter } from "@oh-my-pi/pi-tui/term/paint";
import { termPaintHost } from "./host-modules";
import { parseTtsrBox } from "./leaf-views";
import { objectRecord } from "./object-record";
import { renderInjectRuleRows } from "./render";

// =============================================================================
// Structural host types
// =============================================================================

/** The `ui.custom` slice of the host's UI context the settings dialog uses. */
export interface SettingsUiLike {
	custom<T>(
		factory: (
			ui: ExtensionUiHost,
			theme: ExtensionTheme,
			keybindings: unknown,
			done: (result: T) => void,
		) => ExtensionRender | Promise<ExtensionRender>,
		options?: {
			overlay?: boolean;
			fullscreen?: boolean;
			onHandle?: (handle: { readonly closed: boolean; close(): void }) => void;
		},
	): Promise<T>;
	notify?(message: string, type?: "info" | "warning" | "error"): void;
}

export interface CommandApiLike<Ctx> {
	getCommands(): readonly { name: string }[];
	registerCommand(
		name: string,
		options: {
			description?: string;
			handler: (args: string, ctx: Ctx) => Promise<void>;
		},
	): void;
}

/**
 * Shortcut-registration slice of the host `ExtensionAPI`. Structural, like
 * `CommandApiLike`: the plugin never depends on the host packages at runtime.
 * There is deliberately no counterpart for removal — the host interface has
 * none, which is why a chord change needs a restart.
 */
export interface ShortcutApiLike<Ctx> {
	registerShortcut(
		shortcut: string,
		options: {
			description?: string;
			handler: (ctx: Ctx) => Promise<void> | void;
		},
	): void;
}

// =============================================================================
// Command registration
// =============================================================================

const PREFERRED_COMMAND = "compact-settings";
const FALLBACK_COMMAND = "omp-compact-settings";
const MAX_NUMBERED_FALLBACK = 99;

/**
 * Pick the settings command name, avoiding occupied names: the preferred
 * `compact-settings`, else `omp-compact-settings`, else a deterministic
 * numbered `omp-compact-settings-N` (N from 2). Always returns a usable name
 * (last-resort highest number) rather than throwing.
 * When all 99 numbered fallbacks are occupied, returns the highest number
 * as a last resort rather than throwing.
 */
export function chooseSettingsCommandName(
	registered: readonly string[],
): string {
	if (!registered.includes(PREFERRED_COMMAND)) return PREFERRED_COMMAND;
	if (!registered.includes(FALLBACK_COMMAND)) return FALLBACK_COMMAND;
	for (let n = 2; n <= MAX_NUMBERED_FALLBACK; n++) {
		const candidate = `${FALLBACK_COMMAND}-${n}`;
		if (!registered.includes(candidate)) return candidate;
	}
	return `${FALLBACK_COMMAND}-${MAX_NUMBERED_FALLBACK}`;
}

/**
 * Register the settings command. Runs unconditionally — the command must stay
 * available even when the plugin runtime is globally disabled.
 *
 * Returns the name registered.
 */
export function registerSettingsCommand<Ctx>(
	pi: CommandApiLike<Ctx>,
	options: {
		description: string;
		handler: (args: string, ctx: Ctx) => Promise<void>;
	},
): string {
	let names: readonly string[] = [];
	try {
		names = pi.getCommands().map((command) => command.name);
	} catch {
		// getCommands unavailable (extension runtime not ready): proceed with
		// the preferred name and let the runtime surface a conflict if any.
		names = [];
	}
	const name = chooseSettingsCommandName(names);
	pi.registerCommand(name, options);
	return name;
}

/**
 * Register the display-cycle shortcut. Runs unconditionally, like the settings
 * command: the key must keep working when the runtime is globally disabled —
 * that state is one step of the cycle, and a user who turned the plugin off
 * with the key has to be able to turn it back on with the same key.
 *
 * Returns the chord actually registered. A malformed persisted chord registers
 * the default instead.
 * Whether OMP already holds the chord can only be asked once the session runs
 * (`getShortcutConflict` throws during load), so `session_start` warns then.
 */
export function registerDisplayCycleShortcut<Ctx>(
	pi: ShortcutApiLike<Ctx>,
	chord: string,
	options: {
		description: string;
		handler: (ctx: Ctx) => Promise<void> | void;
	},
): string {
	const key =
		validateDisplayCycleKey(chord) === undefined
			? chord
			: DEFAULT_DISPLAY_CYCLE_KEY;
	pi.registerShortcut(key, options);
	return key;
}

// =============================================================================
// Terminal role painter fallback for unwrapped TTSR notices (omp 19.3.0)
// =============================================================================

const TTSR_ROLE = "omp.notice.ttsr";
let activeTtsrEnabled: (() => boolean) | undefined;
let stockTtsrPainter: Painter | undefined;
let ttsrPainterInstalled = false;

/**
 * Register a terminal role painter for `<section role="omp.notice.ttsr">` so
 * injected rule notices render as single yellow lines without a box background
 * even when omp mounts `TtsrNotice` directly instead of through
 * `TranscriptPresenter`. Delegates to omp's own notice painter when disabled,
 * expanded (`Ctrl+O`), or unrecognized.
 */
export function installTtsrRolePainter(isEnabled: () => boolean): void {
	activeTtsrEnabled = isEnabled;
	if (ttsrPainterInstalled || !termPaintHost) return;
	const probe = {
		kind: "section",
		props: () => ({ role: TTSR_ROLE }),
	} as unknown as UiNode;
	const fallback = termPaintHost.painterFor(probe);
	if (!fallback) return;
	stockTtsrPainter = fallback;
	ttsrPainterInstalled = true;
	termPaintHost.defineRolePainter("section", TTSR_ROLE, (node, cx) => {
		const props = node.props() as { collapsed?: boolean; term?: unknown };
		const stock = stockTtsrPainter;
		if (!activeTtsrEnabled?.() || props.collapsed === false || !stock) {
			return stock ? stock(node, cx) : { rows: [] };
		}
		const box = objectRecord(props.term).box;
		const rules = parseTtsrBox(box, cx.theme.symbols.icon("rewind"));
		if (!rules) return stock(node, cx);
		const rows = renderInjectRuleRows(rules, cx.theme, cx.width);
		return {
			rows:
				cx.height === undefined ? rows : rows.slice(0, Math.max(0, cx.height)),
		};
	});
}
