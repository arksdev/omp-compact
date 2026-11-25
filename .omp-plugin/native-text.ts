/**
 * The plugin's ANSI-styled rows as TSP spans for omp's transcript
 * presenter and Tern's native view.
 *
 * Rows are painted with theme colours (`theme.fg`) and a few fixed colours
 * (`fixedForeground` in render.ts). omp 19.2.0's `ansiSpans` strips all
 * colors, so this module maps active `theme` SGR sequences and fixed RGB
 * escapes back into `TspSpan.s` tokens (`dim`, `muted`, `success`, `error`,
 * `warning`, `accent`, etc.) alongside SGR text attributes.
 */

import { sgrParams, tokens } from "@oh-my-pi/pi-tui/text/ansi";
import type { TspSpan, TspText } from "@oh-my-pi/pi-wire";

import type { Theme } from "./theme-types";

const THEME_COLOR_KEYS = [
	"dim",
	"muted",
	"success",
	"error",
	"warning",
	"accent",
	"toolTitle",
	"customMessageLabel",
	"customMessageText",
	"toolOutput",
	"toolDiffAdded",
	"toolDiffRemoved",
	"bashMode",
	"pythonMode",
	"text",
] as const;

const ATTRIBUTE_TOKENS: Readonly<Record<number, string>> = {
	1: "strong",
	2: "faint",
	3: "em",
	4: "underline",
	7: "inverse",
	9: "strike",
};

const ATTRIBUTE_OFF: Readonly<Record<number, readonly number[]>> = {
	21: [4],
	22: [1, 2],
	23: [3],
	24: [4],
	27: [7],
	29: [9],
};

const BASE_COLOR_SGR: Readonly<Record<string, string>> = {
	"31": "error",
	"32": "success",
	"33": "warning",
	"35": "accent",
	"90": "dim",
};

const FIXED_COLOR_TOKENS: Readonly<Record<string, string>> = Object.fromEntries(
	(
		[
			["#A4D734", "success"],
			["#A1471A", "error"],
			["#8D2A88", "accent"],
		] as const
	).flatMap(([hex, token]) => {
		const ansi = Bun.color(hex, "ansi-16m");
		const params = ansi ? sgrParams(ansi) : undefined;
		return params ? [[params, token] as const] : [];
	}),
);

const themeColorCache = new WeakMap<Theme, Record<string, string>>();

function colorMapFor(theme: Theme | undefined): Record<string, string> {
	if (!theme) return { ...BASE_COLOR_SGR, ...FIXED_COLOR_TOKENS };
	const cached = themeColorCache.get(theme);
	if (cached) return cached;
	const map: Record<string, string> = {
		...BASE_COLOR_SGR,
		...FIXED_COLOR_TOKENS,
	};
	for (const key of THEME_COLOR_KEYS) {
		const ansi = theme.fg(key, "\0").split("\0")[0] || theme.getFgAnsi?.(key);
		if (!ansi) continue;
		for (const token of tokens(ansi)) {
			if (!token.escape) continue;
			const params = sgrParams(token.text);
			if (
				params !== undefined &&
				params !== "" &&
				params !== "0" &&
				params !== "39" &&
				map[params] === undefined
			) {
				map[params] = key;
			}
		}
	}
	themeColorCache.set(theme, map);
	return map;
}

/** One ANSI row as presenter spans preserving theme colors and SGR attributes. */
export function nativeText(line: string, theme?: Theme): TspText {
	const single = line.replace(/\r?\n/g, " ");
	if (!single.includes("\x1b")) return single;
	const colors = colorMapFor(theme);
	const spans: TspSpan[] = [];
	const activeAttrs = new Set<number>();
	let activeColor: string | undefined;
	const push = (text: string): void => {
		if (text === "") return;
		const attrs: string[] = [];
		for (const code of [...activeAttrs].sort((a, b) => a - b)) {
			const attr = ATTRIBUTE_TOKENS[code];
			if (attr) attrs.push(attr);
		}
		const style = activeColor
			? [activeColor, ...attrs].join(" ")
			: attrs.join(" ");
		const last = spans.at(-1);
		if (last && (last.s ?? "") === style) {
			spans[spans.length - 1] = style
				? { t: last.t + text, s: style }
				: { t: last.t + text };
			return;
		}
		spans.push(style ? { t: text, s: style } : { t: text });
	};
	for (const token of tokens(single)) {
		if (!token.escape) {
			push(token.text);
			continue;
		}
		const params = sgrParams(token.text);
		if (params === undefined) continue;
		const parts = params.split(";");
		for (let i = 0; i < parts.length; i++) {
			const raw = parts[i];
			if (raw === undefined) continue;
			const code = raw === "" ? 0 : Number(raw);
			if (code === 0) {
				activeAttrs.clear();
				activeColor = undefined;
			} else if (code === 38 || code === 48 || code === 58) {
				const mode = parts[i + 1];
				const extra = mode === "5" ? 2 : mode === "2" ? 4 : 0;
				if (code === 38 && extra > 0 && i + extra < parts.length) {
					const key = parts.slice(i, i + extra + 1).join(";");
					activeColor = colors[key];
				}
				i += extra;
			} else if (code === 39) {
				activeColor = undefined;
			} else if ((code >= 30 && code <= 37) || (code >= 90 && code <= 97)) {
				activeColor = colors[raw];
			} else if (ATTRIBUTE_TOKENS[code] !== undefined) {
				activeAttrs.add(code);
			} else {
				for (const off of ATTRIBUTE_OFF[code] ?? []) activeAttrs.delete(off);
			}
		}
	}
	return spans;
}
