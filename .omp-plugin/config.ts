import { randomBytes } from "node:crypto";
import type { Stats } from "node:fs";
import { closeSync, constants, fstatSync, openSync } from "node:fs";
import { mkdir, open, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, resolve, sep } from "node:path";

import { readExactAsync, readExactSync } from "./audit";
import {
	canonicalize,
	DEFAULT_DISPLAY_CYCLE_KEY,
	isDisplayCycleKey,
} from "./display-cycle";
import { createKeyedQueue } from "./keyed-queue";
import { isPathInsideRoot } from "./path-inside-root";
import { normalizeToolName } from "./tool-presentation-rules";
import { defaultWarn } from "./warn-sink";

export type CompactMode = "compact" | "live" | "clear";

/**
 * How the transcript draws one tool (see `tool-display.ts`): one-line rows,
 * the newest call's full card while the run works, or always the full card.
 */
export type ToolDisplay = "rows" | "newest" | "open";

export const TOOL_DISPLAYS: readonly ToolDisplay[] = ["rows", "newest", "open"];

/** Longest tool name a display choice is stored for. */
const MAX_TOOL_DISPLAY_NAME = 128;
/** Most per-tool display choices one config keeps. */
const MAX_TOOL_DISPLAY_ENTRIES = 256;

function isToolDisplay(value: unknown): value is ToolDisplay {
	return value === "rows" || value === "newest" || value === "open";
}

/**
 * How Tern's native view draws the stats row. `rows` is the terminal line
 * as is (mono, brackets); the others are Tern's own nodes: `text` one muted
 * line, `chips` a badge per figure, `rule` a divider labelled with the
 * figures, `icons` an icon before each figure, like omp's tool rows. The
 * terminal always draws the line.
 */
export const STATS_STYLES = ["rows", "text", "chips", "rule", "icons"] as const;
export type StatsStyle = (typeof STATS_STYLES)[number];

function isStatsStyle(value: unknown): value is StatsStyle {
	return STATS_STYLES.some((style) => style === value);
}

export interface CompactStatsSettings {
	enabled: boolean;
	actions: boolean;
	sent: boolean;
	received: boolean;
	cache: boolean;
	time: boolean;
	clock: boolean;
	style: StatsStyle;
}

/** Current persisted schema version. Every writer stamps it (update guard);
 * read accepts only this value (normalize guard). */
const SCHEMA_VERSION = 1 as const;

export interface CompactSettings {
	version: 1;
	enabled: boolean;
	mode: CompactMode;
	retainGitLive: boolean;
	compactPaths: boolean;
	compactVibeRows: boolean;
	/**
	 * Opt-in compact presentation of non-blocking advisor notes: proven
	 * `nit`/`concern` cards render as one row per note, blockers, unknown
	 * severities and unproven cards stay native, and expansion restores the
	 * full stock card. Display-only — never persisted session content.
	 */
	compactAdvisorNotes: boolean;
	/**
	 * Leaves Tern's native view to Tern's own folding: the plugin draws
	 * nothing there, as if `enabled` were off, and stays on in a plain
	 * terminal (see `pluginActive`).
	 */
	disableInTern: boolean;
	/**
	 * The newest call of a working run keeps omp's full card, so a running
	 * command and its output stay readable; it folds to its row when the next
	 * call starts. Applies to tools whose display is `rows`.
	 */
	openRunningCall: boolean;
	/**
	 * Chord that cycles the display state (compact -> live -> clear -> off).
	 * Plain text in the JSON; validated by `display-cycle.ts`. A change only
	 * takes effect after restarting OMP: the host has no way to unregister a
	 * shortcut (`ExtensionAPI` exposes `registerShortcut` and nothing else).
	 */
	displayCycleKey: string;
	stats: CompactStatsSettings;
	/**
	 * Per-tool display choices keyed by canonical tool name (an `xd://`
	 * device by its own name). A tool without an entry uses its default.
	 */
	tools: Readonly<Record<string, ToolDisplay>>;
}

export interface CompactSettingsPatch {
	enabled?: boolean;
	mode?: CompactMode;
	retainGitLive?: boolean;
	compactPaths?: boolean;
	compactVibeRows?: boolean;
	compactAdvisorNotes?: boolean;
	disableInTern?: boolean;
	openRunningCall?: boolean;
	displayCycleKey?: string;
	stats?: Partial<CompactStatsSettings>;
	tools?: Readonly<Record<string, ToolDisplay>>;
}

export type EnvLike = Record<string, string | undefined>;

// Config JSON byte/depth budgets.
export const MAX_CONFIG_BYTES = 65_536;
export const MAX_CONFIG_DEPTH = 16;

const CONFIG_OPEN_FLAGS = constants.O_RDONLY | constants.O_NONBLOCK;

function configReadSize(stats: Stats): number {
	if (!stats.isFile()) throw new Error("config is not a regular file");
	if (stats.size > MAX_CONFIG_BYTES) {
		throw new Error(`config JSON is oversized (>${MAX_CONFIG_BYTES} bytes)`);
	}
	return stats.size;
}

function readConfigSync(path: string): string {
	// Nonblocking open plus descriptor-based stat also protects against a
	// regular path being replaced with a FIFO between path inspection and open.
	const fd = openSync(path, CONFIG_OPEN_FLAGS);
	try {
		const size = configReadSize(fstatSync(fd));
		const buffer = readExactSync(fd, size);
		if (!buffer) throw new Error("config size changed during read");
		return buffer.toString("utf8", 0, size);
	} finally {
		closeSync(fd);
	}
}

/** Bounded UTF-8 config text: the default reader of the settings store. */
async function readSettingsText(
	path: string,
	encoding: "utf8",
): Promise<string> {
	const handle = await open(path, CONFIG_OPEN_FLAGS);
	try {
		const size = configReadSize(await handle.stat());
		const buffer = await readExactAsync(handle, size);
		if (!buffer) throw new Error("config size changed during read");
		return buffer.toString(encoding, 0, size);
	} finally {
		await handle.close();
	}
}

const DEFAULT_STATS: CompactStatsSettings = Object.freeze({
	enabled: true,
	actions: true,
	sent: true,
	received: true,
	cache: true,
	time: true,
	clock: true,
	style: "rows",
});

export const DEFAULT_SETTINGS: CompactSettings = Object.freeze({
	version: SCHEMA_VERSION,
	enabled: true,
	mode: "live",
	retainGitLive: true,
	compactPaths: true,
	compactVibeRows: true,
	// Opt-in: the stock card is the safe default; an upgrade must never
	// silently condense transcript content the user has not asked to hide.
	compactAdvisorNotes: false,
	disableInTern: false,
	openRunningCall: false,
	displayCycleKey: DEFAULT_DISPLAY_CYCLE_KEY,
	stats: DEFAULT_STATS,
	tools: Object.freeze({}),
});

function isCompactMode(value: unknown): value is CompactMode {
	return value === "compact" || value === "live" || value === "clear";
}

function isBoolean(value: unknown): value is boolean {
	return typeof value === "boolean";
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

function cloneAndFreeze(settings: CompactSettings): CompactSettings {
	const clone: CompactSettings = {
		version: SCHEMA_VERSION,
		enabled: settings.enabled,
		mode: settings.mode,
		retainGitLive: settings.retainGitLive,
		compactPaths: settings.compactPaths,
		compactVibeRows: settings.compactVibeRows,
		compactAdvisorNotes: settings.compactAdvisorNotes,
		disableInTern: settings.disableInTern,
		openRunningCall: settings.openRunningCall,
		displayCycleKey: settings.displayCycleKey,
		stats: Object.freeze({ ...settings.stats }),
		tools: Object.freeze({ ...settings.tools }),
	};
	return Object.freeze(clone);
}

/**
 * Whether the plugin draws anything: on, unless switched off globally or,
 * in Tern's native view, by `disableInTern`.
 */
export function pluginActive(
	settings: Pick<CompactSettings, "enabled" | "disableInTern">,
	ternView: boolean,
): boolean {
	return settings.enabled && !(ternView && settings.disableInTern);
}

export interface ResolveConfigPathOptions {
	/**
	 * Optional diagnostic sink. Fired at most once per call, and only when an
	 * *explicit* `OMP_COMPACT_CONFIG` is set and rejected — never on the
	 * ordinary no-env path. Callers that construct a settings store pass the
	 * store warn seam so a discarded user intent is visible without spamming
	 * absent-env startups.
	 */
	warn?: (message: string) => void;
	/**
	 * Project root used as the second accepted root for explicit config
	 * paths. Defaults to `process.cwd()`. Injectable for tests.
	 */
	cwd?: string;
}

/**
 * Resolve the plugin config file path. Precedence:
 * `OMP_COMPACT_CONFIG` > `PI_CODING_AGENT_DIR/omp-compact/config.json` >
 * `~/<PI_CONFIG_DIR|.omp>[/profiles/<PI_PROFILE>]/agent/omp-compact/config.json`.
 *
 * Env-derived segments are validated before use:
 * - `PI_PROFILE` must be a single path token (no separators, no `..`,
 *   non-empty).
 * - Explicit `OMP_COMPACT_CONFIG` must resolve under the user's home **or**
 *   the current project root (`cwd`). Project-local config is a legitimate
 *   layout (per-repo settings, integration harness temp dirs); the check
 *   only blocks paths that escape both roots.
 * - `PI_CONFIG_DIR` stays home-only: it names the stock agent config *root*
 *   (profile layout under `~/.omp` / `~/.pi`), not a per-project file.
 *   Project-local agent trees use `PI_CODING_AGENT_DIR` instead.
 * - `PI_CODING_AGENT_DIR` is **not** confined here. The host owns this
 *   variable: `@oh-my-pi/pi-utils` `setAgentDir` / `setProfile` write it
 *   into `process.env`, and `getAgentDir()` resolves it with no home/cwd
 *   gate (pi-utils `dirs.ts` DirResolver accepts any override; help text
 *   documents it as the session storage directory). Named profiles set it
 *   to `~/.omp/profiles/<name>/agent`; default mode honors an explicit
 *   override that may legitimately live outside `$HOME` (container paths,
 *   system install prefixes, integration-harness temp agent dirs). Confining
 *   it to home/cwd would silently fall through to the stock root and drop
 *   the user's settings — the failure mode that already burned this repo
 *   once. Trust boundary: host-set agent directory, not a user-named file
 *   path like `OMP_COMPACT_CONFIG`.
 *
 * Rejected values fall through to the next precedence / default layout.
 * A rejected **explicit** `OMP_COMPACT_CONFIG` also emits one warn when a
 * sink is provided — discarding a path the user named is different from an
 * absent env var. Other rejections stay silent (same fail-open shape as the
 * rest of this module's load path).
 */
export function resolveConfigPath(
	env: EnvLike,
	options: ResolveConfigPathOptions = {},
): string {
	const home = env.HOME || env.USERPROFILE || homedir();
	const cwd = options.cwd ?? process.cwd();
	const explicit = env.OMP_COMPACT_CONFIG;
	if (explicit) {
		const accepted = resolveAcceptedExplicitConfigPath(explicit, home, cwd);
		if (accepted !== undefined) return accepted;
		// User named a path and we threw it away — one diagnostic, not a throw.
		options.warn?.(
			`OMP_COMPACT_CONFIG path is outside home and project cwd (${explicit}); ignoring`,
		);
	}
	// Host-owned agent directory (see JSDoc). Not confined: the host may
	// point it outside home/cwd; rejecting that would redirect config to
	// defaults with no error.
	const agentDir = env.PI_CODING_AGENT_DIR;
	if (agentDir) return join(agentDir, "omp-compact", "config.json");
	// Rejected PI_CONFIG_DIR falls back to the stock ".omp" root silently.
	const configRootRaw = env.PI_CONFIG_DIR;
	const configRoot =
		(configRootRaw
			? resolveConfigRootInsideHome(configRootRaw, home)
			: undefined) ?? join(home, ".omp");
	const profile = sanitizeProfileToken(env.PI_PROFILE);
	const agentBase = profile
		? join(configRoot, "profiles", profile, "agent")
		: join(configRoot, "agent");
	return join(agentBase, "omp-compact", "config.json");
}

/** Single path segment for PI_PROFILE: no separators, no `..`, non-empty. */
const SAFE_PROFILE_TOKEN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function sanitizeProfileToken(profile: string | undefined): string | undefined {
	if (profile === undefined || profile === "") return undefined;
	if (profile.includes("..")) return undefined;
	if (
		profile.includes("/") ||
		profile.includes("\\") ||
		profile.includes(sep)
	) {
		return undefined;
	}
	if (!SAFE_PROFILE_TOKEN.test(profile)) return undefined;
	return profile;
}

/**
 * The resolved path when `candidate` lands at or under `home`, else
 * `undefined`. Relative candidates resolve against `home` (so
 * `PI_CONFIG_DIR=.omp` stays the historical `~/…` layout). Absolute
 * candidates must still live under home. Returning the path rather than a
 * flag keeps the caller from repeating the resolution it just validated —
 * the same shape as `resolveAcceptedExplicitConfigPath` below.
 */
function resolveConfigRootInsideHome(
	candidate: string,
	home: string,
): string | undefined {
	if (candidate === "") return undefined;
	const homeResolved = resolve(home);
	const resolved = isAbsolute(candidate)
		? resolve(candidate)
		: resolve(homeResolved, candidate);
	return isPathInsideRoot(resolved, homeResolved) ? resolved : undefined;
}

/**
 * Explicit `OMP_COMPACT_CONFIG` acceptance: the resolved path must live under
 * home or under the project cwd. Relative candidates are tried against cwd
 * first (project-local layout) and then against home (historical `~/…`
 * relative form). Returns the absolute resolved path on accept, else
 * `undefined` — so a later `readFile` does not depend on process.cwd().
 */
function resolveAcceptedExplicitConfigPath(
	candidate: string,
	home: string,
	cwd: string,
): string | undefined {
	if (candidate === "") return undefined;
	const homeResolved = resolve(home);
	const cwdResolved = resolve(cwd);
	if (isAbsolute(candidate)) {
		const resolved = resolve(candidate);
		if (
			isPathInsideRoot(resolved, homeResolved) ||
			isPathInsideRoot(resolved, cwdResolved)
		) {
			return resolved;
		}
		return undefined;
	}
	const fromCwd = resolve(cwdResolved, candidate);
	if (
		isPathInsideRoot(fromCwd, homeResolved) ||
		isPathInsideRoot(fromCwd, cwdResolved)
	) {
		return fromCwd;
	}
	const fromHome = resolve(homeResolved, candidate);
	if (isPathInsideRoot(fromHome, homeResolved)) return fromHome;
	return undefined;
}

type BoundedParseResult =
	| { ok: true; raw: unknown }
	| { ok: false; reason: string };

/**
 * Parse JSON bounded by byte size and nesting depth. Returns `ok: false`
 * with the failure reason on violation; the warning still carries the full
 * `; using defaults` message for load-time diagnostics.
 *
 * Two-pass approach: a linear scan first rejects oversized or over-deep
 * JSON without allocating a parse tree; `JSON.parse` then runs only on
 * input that passed both structural checks. The pre-scan is not a
 * substitute JSON parser — it only counts bytes and brackets; malformed
 * JSON that passes the scan is caught by `JSON.parse` and returns a
 * failure with a warn.
 */
function parseBoundedJson(
	text: string,
	warn: (message: string) => void,
): BoundedParseResult {
	if (Buffer.byteLength(text, "utf8") > MAX_CONFIG_BYTES) {
		const reason = `config JSON is oversized (max ${MAX_CONFIG_BYTES} bytes)`;
		warn(`${reason}; using defaults`);
		return { ok: false, reason };
	}
	let depth = 0;
	let inString = false;
	let escaped = false;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (inString) {
			if (escaped) {
				escaped = false;
			} else if (ch === "\\") {
				escaped = true;
			} else if (ch === '"') {
				inString = false;
			}
			continue;
		}
		if (ch === '"') {
			inString = true;
		} else if (ch === "{" || ch === "[") {
			depth++;
			if (depth > MAX_CONFIG_DEPTH) {
				const reason = `config JSON nesting depth exceeds ${MAX_CONFIG_DEPTH}`;
				warn(`${reason}; using defaults`);
				return { ok: false, reason };
			}
		} else if (ch === "}" || ch === "]") {
			depth--;
			if (depth < 0) {
				const reason = "config JSON closes a structure before opening one";
				warn(`${reason}; using defaults`);
				return { ok: false, reason };
			}
		}
	}
	try {
		return { ok: true, raw: JSON.parse(text) as unknown };
	} catch {
		const reason = "config JSON is malformed";
		warn(`${reason}; using defaults`);
		return { ok: false, reason };
	}
}

interface NormalizeResult {
	settings: CompactSettings;
	invalid: string[];
}

/**
 * Validate and normalize arbitrary JSON into `CompactSettings`, failing open
 * to defaults per field. Only version 1 is accepted; anything else yields
 * full defaults. `warn` receives one message when any field was rejected.
 */
export function normalizeSettings(
	raw: unknown,
	warn?: (message: string) => void,
): CompactSettings {
	return normalizeWithDiagnostics(raw, warn).settings;
}

function normalizeWithDiagnostics(
	raw: unknown,
	warn?: (message: string) => void,
): NormalizeResult {
	if (!isRecord(raw)) {
		warn?.("config is not a JSON object; using defaults");
		return { settings: DEFAULT_SETTINGS, invalid: ["root"] };
	}
	const version = raw.version;
	if (version !== undefined && version !== SCHEMA_VERSION) {
		warn?.("unsupported config version; using defaults");
		return { settings: DEFAULT_SETTINGS, invalid: ["version"] };
	}
	const invalid: string[] = [];
	const field = (name: string, value: unknown, fallback: boolean): boolean => {
		if (value === undefined) return fallback;
		if (isBoolean(value)) return value;
		invalid.push(name);
		return fallback;
	};
	// Resolved inline in the settings literal below so a rejected chord is
	// named in field order alongside its peers.
	const chord = (value: unknown): string => {
		if (value === undefined) return DEFAULT_SETTINGS.displayCycleKey;
		if (!isDisplayCycleKey(value)) {
			invalid.push("displayCycleKey");
			return DEFAULT_SETTINGS.displayCycleKey;
		}
		// The stored and displayed spelling is the canonical one — the same
		// id the host derives from the keypress (`canonicalize` mirrors the
		// host's `canonicalKeyId`) — so an uppercase chord like `alt+Q` is
		// persisted and shown as `shift+alt+q` instead of registering one id
		// and firing another.
		return canonicalize(value);
	};
	const statsStyle = (value: unknown): StatsStyle => {
		if (value === undefined) return DEFAULT_SETTINGS.stats.style;
		if (isStatsStyle(value)) return value;
		invalid.push("stats.style");
		return DEFAULT_SETTINGS.stats.style;
	};
	const mode =
		raw.mode === undefined
			? DEFAULT_SETTINGS.mode
			: isCompactMode(raw.mode)
				? raw.mode
				: DEFAULT_SETTINGS.mode;
	if (raw.mode !== undefined && !isCompactMode(raw.mode)) {
		invalid.push("mode");
	}

	const settings: CompactSettings = {
		version: SCHEMA_VERSION,
		enabled: field("enabled", raw.enabled, DEFAULT_SETTINGS.enabled),
		mode,
		retainGitLive: field(
			"retainGitLive",
			raw.retainGitLive,
			DEFAULT_SETTINGS.retainGitLive,
		),
		compactPaths: field(
			"compactPaths",
			raw.compactPaths,
			DEFAULT_SETTINGS.compactPaths,
		),
		compactVibeRows: field(
			"compactVibeRows",
			raw.compactVibeRows,
			DEFAULT_SETTINGS.compactVibeRows,
		),
		compactAdvisorNotes: field(
			"compactAdvisorNotes",
			raw.compactAdvisorNotes,
			DEFAULT_SETTINGS.compactAdvisorNotes,
		),
		disableInTern: field(
			"disableInTern",
			raw.disableInTern,
			DEFAULT_SETTINGS.disableInTern,
		),
		openRunningCall: field(
			"openRunningCall",
			raw.openRunningCall,
			DEFAULT_SETTINGS.openRunningCall,
		),
		displayCycleKey: chord(raw.displayCycleKey),
		stats: { ...DEFAULT_SETTINGS.stats },
		tools: DEFAULT_SETTINGS.tools,
	};

	if (isRecord(raw.stats)) {
		settings.stats = {
			enabled: field(
				"stats.enabled",
				raw.stats.enabled,
				settings.stats.enabled,
			),
			actions: field(
				"stats.actions",
				raw.stats.actions,
				settings.stats.actions,
			),
			sent: field("stats.sent", raw.stats.sent, settings.stats.sent),
			received: field(
				"stats.received",
				raw.stats.received,
				settings.stats.received,
			),
			cache: field("stats.cache", raw.stats.cache, settings.stats.cache),
			time: field("stats.time", raw.stats.time, settings.stats.time),
			clock: field("stats.clock", raw.stats.clock, settings.stats.clock),
			style: statsStyle(raw.stats.style),
		};
	} else if (raw.stats !== undefined) {
		invalid.push("stats");
	}

	if (isRecord(raw.tools)) {
		settings.tools = toolDisplays(raw.tools, warn);
	} else if (raw.tools !== undefined) {
		invalid.push("tools");
	}

	if (invalid.length > 0) {
		warn?.(`invalid config field(s): ${invalid.join(", ")}; using defaults`);
	}
	return { settings, invalid };
}

/**
 * The valid per-tool choices of a raw `tools` record, keyed by canonical tool
 * name (`ast-grep` becomes `ast_grep`, the name a call is looked up by; of
 * two spellings of one tool the later wins). Entries
 * with an empty or overlong name, an unknown value, or past the entry cap
 * are skipped with one warning rather than failing the whole field: a stale
 * entry must never block saving the rest of the settings. `fromEntries`
 * keeps a key such as `__proto__` an own property instead of a prototype
 * write.
 */
function toolDisplays(
	raw: Record<string, unknown>,
	warn?: (message: string) => void,
): Record<string, ToolDisplay> {
	const kept = new Map<string, ToolDisplay>();
	let skipped = 0;
	for (const [name, value] of Object.entries(raw)) {
		if (
			name.length === 0 ||
			name.length > MAX_TOOL_DISPLAY_NAME ||
			!isToolDisplay(value) ||
			kept.size >= MAX_TOOL_DISPLAY_ENTRIES
		) {
			skipped++;
			continue;
		}
		kept.set(normalizeToolName(name), value);
	}
	if (skipped > 0)
		warn?.(
			`ignored ${skipped} invalid tools entr${skipped === 1 ? "y" : "ies"}`,
		);
	return Object.fromEntries(kept);
}

// =============================================================================
// Bounded leaf-field patch: concurrent stores with stale snapshots must
// not lose each other's distinct edits. `update()` derives a patch of ONLY
// the leaf fields that differ from this store's loaded snapshot, then applies
// it to a fresh bounded reread immediately before the atomic rename.
// =============================================================================

const TOP_LEVEL_FIELDS = [
	"enabled",
	"mode",
	"retainGitLive",
	"compactPaths",
	"compactVibeRows",
	"compactAdvisorNotes",
	"disableInTern",
	"openRunningCall",
	"displayCycleKey",
] as const;

const STATS_FIELDS = [
	"enabled",
	"actions",
	"sent",
	"received",
	"cache",
	"time",
	"clock",
	"style",
] as const;

/**
 * In-process update queue per config path. The persisted format remains an
 * ordinary atomic JSON file (no lock file or fsync); serializing writers in
 * this process closes the reread-to-rename race so disjoint stale patches
 * compose even when callers use `Promise.all`.
 */
const withUpdateQueue = createKeyedQueue<string>();

/** The leaf fields an update actually changes. */
interface SettingsLeafPatch {
	top: Partial<Pick<CompactSettings, (typeof TOP_LEVEL_FIELDS)[number]>>;
	stats?: Partial<CompactStatsSettings>;
	/** Changed tool choices; `undefined` removes the choice. */
	tools?: Record<string, ToolDisplay | undefined>;
}

/**
 * Only the leaf fields where the desired settings differ from the snapshot.
 * The internal write goes through a `Record` (a union-key write into
 * `Partial<T>` resolves to the property-type intersection); every value is
 * normalized by construction, so the cast is safe.
 */
function diffLeaves<T extends object>(
	base: T,
	desired: T,
	fields: readonly (keyof T)[],
): Partial<T> {
	const changed: Partial<T> = {};
	for (const key of fields) {
		if (desired[key] !== base[key]) {
			(changed as Record<keyof T, unknown>)[key] = desired[key];
		}
	}
	return changed;
}

function deriveLeafPatch(
	base: CompactSettings,
	desired: CompactSettings,
): SettingsLeafPatch {
	const top = diffLeaves(base, desired, TOP_LEVEL_FIELDS);
	const stats = diffLeaves(base.stats, desired.stats, STATS_FIELDS);
	const tools: [string, ToolDisplay | undefined][] = [];
	for (const name of new Set([
		...Object.keys(base.tools),
		...Object.keys(desired.tools),
	])) {
		const next = Object.hasOwn(desired.tools, name)
			? desired.tools[name]
			: undefined;
		const previous = Object.hasOwn(base.tools, name)
			? base.tools[name]
			: undefined;
		if (next !== previous) tools.push([name, next]);
	}
	return {
		top,
		...(Object.keys(stats).length > 0 ? { stats } : {}),
		// `fromEntries`: a `__proto__` key stays an own entry of the patch.
		...(tools.length > 0 ? { tools: Object.fromEntries(tools) } : {}),
	};
}

/**
 * Apply a leaf patch onto the fresh bounded reread's raw record. Fields
 * absent from the patch keep the latest persisted values, so distinct
 * concurrent edits compose; nested objects are rebuilt leaf-by-leaf.
 * Unknown keys of the raw record — top-level and inside stats — are carried
 * through untouched, so a save never strips fields a newer release (or an
 * older one, like the retired `autoShake` and `host` groups) wrote. Tool
 * choices merge per name; an `undefined` choice deletes the entry.
 */
function applyLeafPatch(
	latest: Record<string, unknown>,
	patch: SettingsLeafPatch,
): Record<string, unknown> {
	const raw: Record<string, unknown> = { ...latest, ...patch.top };
	const stats = latest.stats;
	if (patch.stats !== undefined) {
		raw.stats = {
			...(stats !== null && typeof stats === "object" ? stats : {}),
			...patch.stats,
		};
	}
	if (patch.tools !== undefined) {
		const tools = latest.tools;
		const merged = new Map<string, unknown>(
			tools !== null && typeof tools === "object" && !Array.isArray(tools)
				? Object.entries(tools)
				: [],
		);
		for (const [name, display] of Object.entries(patch.tools)) {
			// Every spelling of the tool on disk goes, so a hand-written
			// `ast-grep` cannot bring a removed `ast_grep` choice back on load.
			for (const key of [...merged.keys()]) {
				if (normalizeToolName(key) === name) merged.delete(key);
			}
			if (display !== undefined) merged.set(name, display);
		}
		raw.tools = Object.fromEntries(merged);
	}
	return raw;
}

/**
 * Hard environment overrides currently in force: `OMP_COMPACT_PLUGIN=0|false`
 * and legacy `OMP_COMPACT_MODE=off` force `enabled` (both may be set at
 * once); an explicit compact/live/clear `OMP_COMPACT_MODE` forces `mode`.
 * The settings save flow uses this to name the variables that mask a
 * just-saved value — it never guesses names from the effective diff alone.
 */
export interface EnvOverrides {
	/** Env vars currently forcing `enabled` (empty when none). */
	enabledBy: ReadonlyArray<"OMP_COMPACT_PLUGIN" | "OMP_COMPACT_MODE">;
	/** Env var currently forcing `mode` (undefined when none). */
	modeBy?: "OMP_COMPACT_MODE";
}

export function resolveEnvOverrides(env: EnvLike): EnvOverrides {
	const enabledBy: Array<"OMP_COMPACT_PLUGIN" | "OMP_COMPACT_MODE"> = [];
	if (env.OMP_COMPACT_PLUGIN === "0" || env.OMP_COMPACT_PLUGIN === "false") {
		enabledBy.push("OMP_COMPACT_PLUGIN");
	}
	if (env.OMP_COMPACT_MODE === "off") {
		enabledBy.push("OMP_COMPACT_MODE");
	}
	return {
		enabledBy,
		modeBy: isCompactMode(env.OMP_COMPACT_MODE)
			? "OMP_COMPACT_MODE"
			: undefined,
	};
}

/**
 * Thrown by `update()` when the existing persisted config cannot be safely
 * read, parsed, or validated. The save refuses to overwrite a file it cannot
 * merge with — only a genuinely missing file (ENOENT) falls back to
 * defaults. The message is surfaced verbatim by the settings UI error line.
 */
export class ConfigUpdateError extends Error {
	constructor(message: string) {
		super(`omp-compact: ${message}`);
		this.name = "ConfigUpdateError";
	}
}

export interface CompactSettingsStore {
	load(): Promise<CompactSettings>;
	snapshot(): CompactSettings;
	/**
	 * The layer actually on disk (no env overrides applied). Optional for the
	 * same reason as `overrides?()`: read-only consumers and fakes implement
	 * the interface without a persisted layer, and the save flow then falls
	 * back to the values it requested.
	 */
	persistedSnapshot?(): CompactSettings;
	/**
	 * Persist `patch` on top of the persisted layer. By default values equal
	 * to a hard env override are taken for echoes of the effective snapshot
	 * and dropped (`omitEnvEchoes`); `explicit` says the patch was built from
	 * the persisted layer (`persistedSnapshot()`), so every value in it is the
	 * user's own and is kept.
	 */
	update(
		patch: CompactSettingsPatch,
		options?: { explicit?: boolean },
	): Promise<CompactSettings>;
	/**
	 * Hard env overrides currently in force (see `resolveEnvOverrides`).
	 * Optional so read-only consumers (e.g. ModePolicy fakes) can implement
	 * the interface without env knowledge; the save flow then degrades to
	 * no warning.
	 */
	overrides?(): EnvOverrides;
	subscribe(fn: (settings: CompactSettings) => void): () => void;
}

export interface StoreDeps {
	env?: EnvLike;
	path?: string;
	warn?: (message: string) => void;
	/**
	 * Read seam for the persisted config file, injectable so tests can force
	 * deterministic non-ENOENT failures (EACCES/EIO) without chmod. Defaults
	 * to the bounded regular-file reader (nonblocking open, descriptor stat,
	 * at most MAX_CONFIG_BYTES + 1 bytes read, no growth/shrink accepted).
	 */
	readFile?: (path: string, encoding: "utf8") => Promise<string>;
}

/**
 * Read just the display-cycle chord, synchronously.
 *
 * The host registers extension shortcuts from whatever the factory declared by
 * the time it returns, and there is no way to unregister or re-register one
 * later (`ExtensionAPI` exposes `registerShortcut` and no counterpart), so the
 * chord has to be known before the plugin's synchronous entry point ends —
 * `load()` would resolve one microtask too late. Fail-open exactly like
 * `load()`: any unreadable, malformed, over-bounds or invalid value yields the
 * default chord, and every other setting still goes through the async store.
 */
export function readDisplayCycleKeySync(deps: StoreDeps = {}): string {
	const env = deps.env ?? process.env;
	const path = deps.path ?? resolveConfigPath(env);
	let text: string;
	try {
		text = readConfigSync(path);
	} catch {
		return DEFAULT_SETTINGS.displayCycleKey;
	}
	const parsed = parseBoundedJson(text, () => {});
	if (!parsed.ok || !isRecord(parsed.raw)) {
		return DEFAULT_SETTINGS.displayCycleKey;
	}
	if (
		parsed.raw.version !== undefined &&
		parsed.raw.version !== SCHEMA_VERSION
	) {
		return DEFAULT_SETTINGS.displayCycleKey;
	}
	const chord = parsed.raw.displayCycleKey;
	// Same canonicalization as normalizeSettings: the chord the host
	// registers is the canonical spelling, so a chord stored as `alt+Q` by a
	// release before canonicalization still registers as `shift+alt+q` — the
	// id derived from the physical keypress. The file is deliberately not
	// rewritten here: reads never write, and the next chord-changing save
	// persists the canonical spelling.
	return isDisplayCycleKey(chord)
		? canonicalize(chord)
		: DEFAULT_SETTINGS.displayCycleKey;
}

/**
 * Drop explicit `undefined` values from a patch object (top level or the
 * stats group): `undefined` means "leave the persisted value alone", never
 * "write absent" — a present-but-undefined key must not overwrite what the
 * file already holds.
 */
function omitUndefinedValues<T extends object>(
	patch: T | undefined,
): Partial<T> {
	return Object.fromEntries(
		Object.entries(patch ?? {}).filter(([, value]) => value !== undefined),
	) as Partial<T>;
}

/** Deduplicating warning sink plus its lifecycle reset (see createWarnOnce). */
interface WarnOnce {
	(key: string, message: string): void;
	clear(): void;
}

/**
 * Deduplicating warning sink: the first message per `key` reaches `warn`,
 * later messages for the same key are dropped. Keys are opaque — callers
 * choose the granularity (config phase, host path, ...). `clear()` resets the
 * dedup state for callers whose sink lifetime is shorter than the module's
 * (e.g. a sink disposed between warning opportunities).
 */
function createWarnOnce(warn: (message: string) => void): WarnOnce {
	const warned = new Set<string>();
	const warnOnce = (key: string, message: string): void => {
		if (warned.has(key)) return;
		warned.add(key);
		warn(message);
	};
	warnOnce.clear = () => warned.clear();
	return warnOnce;
}

export function createSettingsStore(
	deps: StoreDeps = {},
): CompactSettingsStore {
	const env = deps.env ?? process.env;
	const warn = deps.warn ?? defaultWarn;
	// Resolve after warn is bound so a rejected explicit OMP_COMPACT_CONFIG
	// can surface one diagnostic through the store warn seam.
	const path = deps.path ?? resolveConfigPath(env, { warn });
	const readConfigFile = deps.readFile ?? readSettingsText;
	const warnOnce = createWarnOnce(warn);

	// The normalized user config (what load() read / update() persisted).
	// Environment overrides are NEVER written into this layer.
	let persisted: CompactSettings = DEFAULT_SETTINGS;
	// The effective snapshot: persisted settings with hard environment
	// overrides reapplied, kept authoritative until process env changes.
	let current: CompactSettings = DEFAULT_SETTINGS;
	let loaded = false;
	let nextSnapshot = 0;
	let appliedSnapshot = 0;
	const subscribers = new Set<(settings: CompactSettings) => void>();

	/**
	 * Hard environment overrides (legacy contracts):
	 * `OMP_COMPACT_PLUGIN=0|false` and legacy `OMP_COMPACT_MODE=off` disable
	 * the runtime (the settings command stays registered); an explicit
	 * `OMP_COMPACT_MODE` of compact/live/clear pins the mode. Reapplied on
	 * every load AND every update, so the settings menu can never bypass a
	 * hard override mid-session. The conditions mirror `resolveEnvOverrides`
	 * exactly — the effective layer and the save-flow warning must never
	 * diverge.
	 */
	function applyEnvOverrides(settings: CompactSettings): CompactSettings {
		const { enabledBy, modeBy } = resolveEnvOverrides(env);
		let next = settings;
		if (enabledBy.length > 0) {
			// `OMP_COMPACT_MODE=off` is the legacy env contract (pre-upgrade
			// shipped behavior): a literal `off` hard-disables the runtime —
			// the same effective state as enabled=false — while the settings
			// command stays registered. The new compact/live/clear values
			// keep their mode meaning; anything else is ignored.
			next = { ...next, enabled: false };
		}
		if (modeBy !== undefined) {
			next = { ...next, mode: env.OMP_COMPACT_MODE as CompactMode };
		}
		return next;
	}

	/**
	 * Drop patch entries that merely echo a hard env override back at the
	 * store. `load()` hands out the EFFECTIVE snapshot and the display cycle
	 * saves that whole snapshot back (the save flow runs its step on it), so
	 * an env-forced `enabled`/`mode` arrives in the patch looking
	 * exactly like a user edit — and `deriveLeafPatch` would then write it
	 * into the file, baking the override in for every future session. A
	 * patch value that DIFFERS from the forced one is a genuine user edit
	 * and is persisted as requested; the effective layer keeps masking it
	 * (see `applyEnvOverrides`) and the save flow reports that mask.
	 *
	 * Echoed keys are set to `undefined` rather than deleted: the merge in
	 * `update()` already drops undefined patch keys as "leave the persisted
	 * value alone" (see `omitUndefinedValues`).
	 */
	function omitEnvEchoes(patch: CompactSettingsPatch): CompactSettingsPatch {
		const { enabledBy, modeBy } = resolveEnvOverrides(env);
		const next = { ...patch };
		// enabledBy in force means the effective `enabled` is pinned false.
		if (enabledBy.length > 0 && next.enabled === false) {
			next.enabled = undefined;
		}
		if (modeBy !== undefined && next.mode === env.OMP_COMPACT_MODE) {
			next.mode = undefined;
		}
		return next;
	}

	/**
	 * Raw read of the persisted config that distinguishes a genuinely
	 * missing file from any other failure, so load stays fail-open while the
	 * save path can fail closed on everything but ENOENT.
	 */
	type RawConfigRead =
		| { kind: "missing" }
		| { kind: "error"; error: Error }
		| { kind: "ok"; text: string };
	async function readRawConfig(): Promise<RawConfigRead> {
		try {
			const text = await readConfigFile(path, "utf8");
			return { kind: "ok", text };
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "ENOENT") {
				return { kind: "missing" };
			}
			return { kind: "error", error: error as Error };
		}
	}

	/**
	 * Fail-open bounded reread with the same default/warn diagnostics as
	 * `load()`: missing file -> defaults (no warning), malformed/oversized/
	 * over-deep -> defaults with warn-once. Never a lock or retry loop.
	 */
	async function readLatest(): Promise<CompactSettings> {
		const read = await readRawConfig();
		if (read.kind === "missing") return DEFAULT_SETTINGS;
		if (read.kind === "error") {
			warnOnce("read", `failed to read config ${path}: ${read.error.message}`);
			return DEFAULT_SETTINGS;
		}
		const parsed = parseBoundedJson(read.text, (message) =>
			warnOnce("parse", message),
		);
		if (!parsed.ok) return DEFAULT_SETTINGS;
		return normalizeWithDiagnostics(parsed.raw, (message) =>
			warnOnce("normalize", message),
		).settings;
	}

	/**
	 * Fail-closed bounded reread for the save path: only a genuinely missing
	 * file (ENOENT) may fall back to defaults. An existing config that
	 * cannot be read, parsed, or validated throws `ConfigUpdateError`, so an
	 * update never persists defaults+patch over a file it cannot safely
	 * merge with. Returns both the normalized settings and the raw
	 * bounded-parsed record: the raw record preserves unknown keys (fields a
	 * newer host wrote that this schema does not know) through the leaf-patch
	 * merge; a missing file seeds defaults so the first save keeps writing
	 * defaults+patch exactly as before.
	 */
	async function readLatestStrict(): Promise<{
		settings: CompactSettings;
		raw: Record<string, unknown>;
	}> {
		const read = await readRawConfig();
		if (read.kind === "missing")
			return { settings: DEFAULT_SETTINGS, raw: { ...DEFAULT_SETTINGS } };
		if (read.kind === "error") {
			throw new ConfigUpdateError(
				`existing config ${path} could not be read (${read.error.message}); refusing to overwrite it`,
			);
		}
		const parsed = parseBoundedJson(read.text, (message) =>
			warnOnce("parse", message),
		);
		if (!parsed.ok) {
			throw new ConfigUpdateError(
				`existing config ${path} could not be parsed (${parsed.reason}); refusing to overwrite it`,
			);
		}
		const { settings, invalid } = normalizeWithDiagnostics(
			parsed.raw,
			(message) => warnOnce("normalize", message),
		);
		if (invalid.length > 0) {
			throw new ConfigUpdateError(
				`existing config ${path} has invalid field(s): ${invalid.join(", ")}; refusing to overwrite it`,
			);
		}
		return { settings, raw: parsed.raw as Record<string, unknown> };
	}

	async function load(): Promise<CompactSettings> {
		const request = ++nextSnapshot;
		const settings = await readLatest();
		// A newer read or committed save owns the baseline. An older inode's
		// delayed completion must not turn the next requested save into a no-op.
		if (request < appliedSnapshot) return current;
		appliedSnapshot = request;
		persisted = cloneAndFreeze(settings);
		loaded = true;
		current = cloneAndFreeze(applyEnvOverrides(settings));
		return current;
	}

	/**
	 * Serialize a merged config record the way it is persisted: pretty
	 * printed with a trailing newline. Used by the write-side bound check and
	 * the atomic write so both measure the exact same bytes.
	 */
	function serializeRecord(record: Record<string, unknown>): string {
		return `${JSON.stringify(record, null, 2)}\n`;
	}

	async function persistText(text: string): Promise<void> {
		const tmp = join(
			dirname(path),
			`.${basename(path)}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`,
		);
		try {
			await writeFile(tmp, text, "utf8");
			await rename(tmp, path);
		} catch (error) {
			await rm(tmp, { force: true }).catch(() => undefined);
			throw error;
		}
	}

	async function update(
		patch: CompactSettingsPatch,
		options: { explicit?: boolean } = {},
	): Promise<CompactSettings> {
		const next = await withUpdateQueue(path, async () => {
			if (!loaded) await load();
			// Merge on top of the PERSISTED layer: a save expresses the user's
			// requested values and must not bake environment overrides into the
			// config file. Callers that save back the EFFECTIVE snapshot they were
			// handed get the patch stripped of values that merely echo a hard env
			// override (see `omitEnvEchoes`) — otherwise the leaf diff below would
			// mistake a forced value for a user edit. An explicit patch was built
			// from the persisted layer, so it carries no echoes to strip.
			const requested = options.explicit ? patch : omitEnvEchoes(patch);
			const merged: Record<string, unknown> = {
				...persisted,
				// Skip undefined keys in the patch so they don't overwrite persisted
				// values; the stats group gets the same treatment.
				...omitUndefinedValues(requested),
				stats: { ...persisted.stats, ...omitUndefinedValues(patch.stats) },
			};
			const { settings: desired, invalid } = normalizeWithDiagnostics(
				merged,
				warn,
			);
			if (invalid.length > 0) {
				throw new Error(
					`omp-compact: invalid settings update (${invalid.join(", ")}); nothing was saved`,
				);
			}
			// Only the leaf fields this save actually changes relative to
			// this store's snapshot are written. The bounded in-process queue keeps
			// reread, diffing, and atomic rename ordered for Promise.all callers; a
			// same-field conflict resolves by queue/rename order (last successful writer).
			const leafPatch = deriveLeafPatch(persisted, desired);
			// Re-read immediately before the atomic rename and apply only this
			// leaf patch. A genuinely missing file falls back to defaults; an
			// existing file that cannot be read, parsed, or validated fails
			// closed (`ConfigUpdateError`) before anything is written, so a
			// broken config is never replaced by defaults+patch. There is no
			// lock file or retry loop.
			await mkdir(dirname(path), { recursive: true });
			const latest = await readLatestStrict();
			// The leaf patch lands on the RAW bounded-parsed record, not the
			// normalized settings: unknown keys a newer host wrote survive the
			// save verbatim, while known-field validation still runs on the
			// merged record below.
			const mergedRecord = applyLeafPatch(latest.raw, leafPatch);
			// The persisted record must always declare its schema version: a
			// raw record without one (a legacy file that lost the key) would
			// otherwise stay version-less forever, indistinguishable from a v1
			// file once a v2 format appears. readLatestStrict already rejected
			// every non-1 version, so only the absent case reaches this guard
			// and an existing `version: 1` is never rewritten.
			if (mergedRecord.version !== SCHEMA_VERSION) {
				mergedRecord.version = SCHEMA_VERSION;
			}
			const { settings: mergedSettings, invalid: latestInvalid } =
				normalizeWithDiagnostics(mergedRecord, warn);
			if (latestInvalid.length > 0) {
				throw new Error(
					`omp-compact: invalid merged settings (${latestInvalid.join(", ")}); nothing was saved`,
				);
			}
			// Write-side bound: the strict reread was bounded, but preserving
			// unknown keys must never let the merged record escape the bounded
			// JSON contract (size/depth) on the way out. The check measures the
			// exact serialized bytes that will be written.
			const mergedText = serializeRecord(mergedRecord);
			const bounded = parseBoundedJson(mergedText, () => {});
			if (!bounded.ok) {
				throw new ConfigUpdateError(
					`merged config would exceed the bounded JSON contract (${bounded.reason}); nothing was saved`,
				);
			}
			await persistText(mergedText);
			appliedSnapshot = ++nextSnapshot;
			persisted = cloneAndFreeze(mergedSettings);
			current = cloneAndFreeze(applyEnvOverrides(mergedSettings));
			return current;
		});
		// Post-commit: the file and snapshots are already authoritative. A
		// throwing subscriber must not make the save look failed or skip later
		// listeners. Failures are warn-once by class (never by Error.message).
		for (const fn of [...subscribers]) {
			try {
				fn(next);
			} catch {
				warnOnce(
					"subscriber",
					"settings subscriber failed after commit (later listeners still notified)",
				);
			}
		}
		return next;
	}

	function snapshot(): CompactSettings {
		// `current` is deep-frozen at every assignment (load/update replace the
		// whole object; the nested stats group is frozen too). Returning
		// it avoids a per-call clone on hot paths (displayPaths, stats render).
		return current;
	}

	function subscribe(fn: (settings: CompactSettings) => void): () => void {
		subscribers.add(fn);
		return () => {
			subscribers.delete(fn);
		};
	}

	return {
		load,
		snapshot,
		// `persisted` is deep-frozen at every assignment, exactly like
		// `current` — no per-call clone needed.
		persistedSnapshot: () => persisted,
		update,
		overrides: () => resolveEnvOverrides(env),
		subscribe,
	};
}
