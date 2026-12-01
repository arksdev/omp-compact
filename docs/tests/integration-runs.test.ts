/**
 * A logical run as the user watches it: calls across several responses,
 * the answer or an abort/error at its end, in each display mode, with
 * settings that change while it runs and tool ids that repeat.
 */
import { afterAll, describe, expect, spyOn, test } from "bun:test";

import { AuditLifecycle } from "../../.omp-plugin/audit-lifecycle";
import { parseXdUrl } from "../../.omp-plugin/host-modules";
import { ModePolicy } from "../../.omp-plugin/mode-policy";
import {
	assistant,
	addBlock,
	beginRun,
	boot,
	type BootedPlugin,
	continueRun,
	dispatch,
	endRun,
	endTool,
	type Mode,
	renameBlock,
	rows,
	runTool,
	startTool,
	stockDescribe,
	textResult,
} from "./integration-kit";
import { cleanupStockSettings } from "./test-stock-host";

afterAll(() => {
	cleanupStockSettings();
});

const COMMIT = textResult(
	"[main abc1234] change\n 1 file changed, 1 insertion(+)",
);

/** Runs `body` as inside Tern's native view, where `newest` folds older cards. */
async function inTern(body: () => Promise<void>): Promise<void> {
	const savedTerm = Bun.env.TERM_PROGRAM;
	const savedNative = Bun.env.PI_TUI_NATIVE;
	Bun.env.TERM_PROGRAM = "tern";
	delete Bun.env.PI_TUI_NATIVE;
	try {
		await body();
	} finally {
		if (savedTerm === undefined) delete Bun.env.TERM_PROGRAM;
		else Bun.env.TERM_PROGRAM = savedTerm;
		if (savedNative !== undefined) Bun.env.PI_TUI_NATIVE = savedNative;
	}
}

const VIBE_LIST = {
	content: [{ type: "text", text: "- `audit-worker` [good] idle" }],
	details: {
		op: "list",
		screens: [
			{
				id: "audit-worker",
				cli: "good",
				state: "idle",
				model: "AuraPass/grok-4.5:medium",
				turns: 2,
				queued: 0,
				trace: [],
				outputTail: [],
				lastActivity: "Reported the registry diff",
				lastActivityAt: 1_000,
			},
		],
	},
};

/** Two responses: a grep and a commit, then another grep. */
async function twoResponses(mode: Mode) {
	const booted = await boot(mode);
	await beginRun(booted);
	await runTool(booted, "g1", "grep", { pattern: "first" });
	await runTool(
		booted,
		"b1",
		"bash",
		{ command: "git commit -m change" },
		COMMIT,
	);
	await continueRun(booted);
	await runTool(booted, "g2", "grep", { pattern: "second" });
	return booted;
}

/** Press the display-mode shortcut `times` times. */
async function cycleMode(booted: BootedPlugin, times: number) {
	const cycle = [...booted.shortcuts.values()][0];
	if (!cycle) throw new Error("cycle shortcut not registered");
	for (let press = 0; press < times; press++) await cycle(booted.context);
}

function todoList(task: string): unknown {
	return {
		content: [{ type: "text", text: "ok" }],
		details: {
			phases: [
				{ name: "Phase", tasks: [{ content: task, status: "pending" }] },
			],
			completedTasks: [],
		},
	};
}

function jobs(status: string): unknown {
	return {
		content: [{ type: "text", text: "state" }],
		details: {
			jobs: [
				{
					id: "Scout",
					type: "task",
					status,
					label: "Scout",
					startTime: 0,
					durationMs: 1000,
				},
			],
		},
	};
}

stockDescribe("a logical run", () => {
	test("live: every response's calls stay until the answer, then only the commit summary", async () => {
		const booted = await twoResponses("live");
		const working = rows(booted);
		expect(working).toContain("grep: first");
		expect(working).toContain("git commit abc1234 change");
		expect(working).toContain("grep: second");

		await endRun(booted);
		expect(rows(booted)).toBe("• git commit: abc1234");
	});

	test("compact keeps every response's calls after the answer", async () => {
		const booted = await twoResponses("compact");
		await endRun(booted);
		const text = rows(booted);
		expect(text).toContain("grep: first");
		expect(text).toContain("git commit abc1234 change");
		expect(text).toContain("grep: second");
	});

	test("clear shows nothing while working and only the commit summary after", async () => {
		const booted = await twoResponses("clear");
		expect(rows(booted)).toBe("");
		await endRun(booted);
		expect(rows(booted)).toBe("• git commit: abc1234");
	});

	for (const stop of ["aborted", "error"] as const) {
		test(`${stop}: live and compact keep the whole log, clear keeps only the commit`, async () => {
			for (const mode of ["live", "compact"] as const) {
				const booted = await twoResponses(mode);
				await endRun(booted, stop);
				const text = rows(booted);
				expect(text, mode).toContain("grep: first");
				expect(text, mode).toContain("git commit abc1234 change");
				expect(text, mode).toContain("grep: second");
			}
			const clear = await twoResponses("clear");
			await endRun(clear, stop);
			expect(rows(clear)).toBe("• git commit: abc1234");
		});
	}

	test("an answer with no visible text keeps the whole log", async () => {
		const booted = await twoResponses("live");
		await endRun(booted, "stop", "  ");
		expect(rows(booted)).toContain("grep: first");
	});

	test("a settings change mid-run applies from the next run", async () => {
		const booted = await boot("live");
		const cycle = [...booted.shortcuts.values()][0];
		if (!cycle) throw new Error("cycle shortcut not registered");
		await beginRun(booted);
		await runTool(booted, "g1", "grep", { pattern: "first" });
		// live -> clear
		await cycle(booted.context);
		await continueRun(booted);
		await runTool(booted, "g2", "grep", { pattern: "second" });
		// Still live: the continuation keeps the mode the run started with.
		expect(rows(booted)).toContain("grep: second");
		await endRun(booted);
		expect(rows(booted)).toBe("");

		// The next run is clear, so even its working rows stay hidden.
		await beginRun(booted);
		await runTool(booted, "g3", "grep", { pattern: "third" });
		expect(rows(booted)).toBe("");
	});

	test("turning the plugin off mid-run leaves the next run on omp's own cards", async () => {
		const booted = await boot("clear");
		const cycle = [...booted.shortcuts.values()][0];
		if (!cycle) throw new Error("cycle shortcut not registered");
		await beginRun(booted);
		// clear -> off
		await cycle(booted.context);
		await runTool(booted, "g1", "grep", { pattern: "first" });
		expect(rows(booted)).toBe("");
		await endRun(booted);

		await beginRun(booted);
		await runTool(booted, "g2", "grep", { pattern: "second" });
		await endRun(booted);
		// omp's full grep card, framed and multi-row.
		expect(rows(booted)).toContain("second");
		expect(rows(booted).split("\n").length).toBeGreaterThan(1);
	});

	test("a call streaming before its start event draws compact under its final id", async () => {
		const booted = await boot("live");
		await beginRun(booted);
		// The model streams the arguments before omp knows the call's id.
		const block = addBlock(booted, "", "bash", { command: "ls" });
		expect(rows(booted)).toBe("• bash: ls");
		block.updateArgs({ command: "ls -la" });
		renameBlock(block, "real-1");
		expect(rows(booted)).toBe("• bash: ls -la");
		await dispatch(booted, {
			type: "tool_execution_start",
			toolCallId: "real-1",
			toolName: "bash",
			args: { command: "ls -la" },
		});
		await endTool(booted, block, "real-1", "bash");
		expect(rows(booted)).toContain("bash: ls -la");
		await endRun(booted);
		expect(rows(booted)).toBe("");
	});

	test("in Tern a row with Git evidence keeps the plugin's label", () =>
		inTern(async () => {
			const booted = await boot("compact");
			await beginRun(booted);
			await runTool(
				booted,
				"b1",
				"bash",
				{ command: "git commit -m change" },
				COMMIT,
			);
			expect(rows(booted)).toContain("git commit abc1234 change");
		}));

	test("a repeated tool id leaves a compact run's row in place when a live run reuses it", async () => {
		const booted = await boot("compact");
		await beginRun(booted);
		await runTool(booted, "call_0", "grep", { pattern: "first" });
		await endRun(booted);
		expect(rows(booted)).toBe("• grep: first");

		// compact -> live
		await cycleMode(booted, 1);
		await beginRun(booted);
		await runTool(booted, "call_0", "grep", { pattern: "second" });
		const working = rows(booted);
		expect(working).toContain("grep: first");
		expect(working).toContain("grep: second");
		await endRun(booted);
		expect(rows(booted)).toBe("• grep: first");
	});

	test("a repeated tool id keeps a live run's call hidden when a compact run reuses it", async () => {
		const booted = await boot("live");
		await beginRun(booted);
		await runTool(booted, "call_0", "grep", { pattern: "first" });
		await endRun(booted);
		expect(rows(booted)).toBe("");

		// live -> clear -> off -> compact
		await cycleMode(booted, 3);
		await beginRun(booted);
		await runTool(booted, "call_0", "grep", { pattern: "second" });
		expect(rows(booted)).toBe("• grep: second");
		await endRun(booted);
		expect(rows(booted)).toBe("• grep: second");
	});

	test("a repeated tool id tells blocks apart though omp adds the intent to a live block", async () => {
		const booted = await boot("compact");
		await beginRun(booted);
		await runTool(booted, "call_0", "grep", { pattern: "first" });
		await endRun(booted);
		await cycleMode(booted, 1);

		await beginRun(booted);
		await dispatch(booted, {
			type: "tool_execution_start",
			toolCallId: "call_0",
			toolName: "grep",
			args: { pattern: "second" },
			intent: "Searching",
		});
		const block = addBlock(booted, "call_0", "grep", {
			pattern: "second",
			i: "Searching",
		});
		await endTool(booted, block, "call_0", "grep");
		await endRun(booted);
		expect(rows(booted)).toBe("• grep: first");
	});

	test("a tool's own `i` argument tells repeated ids apart", async () => {
		const booted = await boot("compact");
		await beginRun(booted);
		await runTool(booted, "call_0", "computer", { i: "first", code: "x" });
		await endRun(booted);
		await cycleMode(booted, 1);
		await beginRun(booted);
		await runTool(booted, "call_0", "computer", { i: "second", code: "x" });
		await endRun(booted);
		expect(rows(booted)).toContain("first");
		expect(rows(booted)).not.toContain("second");
	});

	test("calls repeating both id and arguments across runs draw as the newest", async () => {
		const booted = await boot("compact");
		await beginRun(booted);
		await runTool(booted, "call_0", "grep", { pattern: "same" });
		await endRun(booted);
		await cycleMode(booted, 1);
		await beginRun(booted);
		await runTool(booted, "call_0", "grep", { pattern: "same" });
		await endRun(booted);
		expect(rows(booted)).toBe("");
	});

	test("a streaming block with a repeated tool id draws as the open run before tool_execution_start", async () => {
		const booted = await boot("live");
		await beginRun(booted);
		await runTool(booted, "call_0", "grep", { pattern: "first" });
		await endRun(booted);
		expect(rows(booted)).toBe("");

		await beginRun(booted);
		// Stream the new block before tool_execution_start arrives.
		const block = addBlock(booted, "call_0", "grep", { pattern: "second" });
		expect(rows(booted)).toContain("grep: second");
		await dispatch(booted, {
			type: "tool_execution_start",
			toolCallId: "call_0",
			toolName: "grep",
			args: { pattern: "second" },
		});
		await endTool(booted, block, "call_0", "grep");
		expect(rows(booted)).toContain("grep: second");
		await endRun(booted);
		expect(rows(booted)).toBe("");
	});

	test("an aborted un-resulted call stays in its own run when redrawn during a new run", async () => {
		const booted = await boot("live");
		await beginRun(booted);
		const aborted = await startTool(booted, "call_aborted", "grep", {
			pattern: "needle",
		});
		await endRun(booted, "aborted");
		expect(rows(booted)).toContain("grep: needle");

		// Re-query the un-resulted block (`isPartial: true, result: undefined`)
		// while a new run is open, then settle the new run.
		await beginRun(booted);
		aborted.setExpanded(true);
		aborted.setExpanded(false);
		await endRun(booted);
		expect(rows(booted)).toContain("grep: needle");
	});

	test("an unknown tool gets omp's one-row summary in every mode and phase", async () => {
		for (const mode of ["live", "compact", "clear"] as const) {
			const booted = await boot(mode);
			await beginRun(booted);
			await runTool(booted, "u1", "brand_new_tool", { target: "x" });
			const working = rows(booted);
			expect(working.split("\n"), mode).toHaveLength(1);
			expect(working.toLowerCase(), mode).toContain("brand");
			await endRun(booted);
			expect(rows(booted), mode).toBe(working);
		}
	});

	test("an expanded block draws omp's full card, hidden calls included", async () => {
		const booted = await boot("live");
		await beginRun(booted);
		const shown = await runTool(booted, "g1", "grep", { pattern: "first" });
		await endRun(booted);
		expect(rows(booted)).toBe("");
		// Ctrl+O on a call the answer hid.
		shown.setExpanded(true);
		const expanded = rows(booted);
		expect(expanded).toContain("first");
		expect(expanded).not.toContain("• grep: first");
	});

	test("vibe workers draw as the plugin's rows, or omp's card with compactVibeRows off", async () => {
		const compactRows = await boot("live");
		await beginRun(compactRows);
		const list = await runTool(compactRows, "v1", "vibe_list", {}, VIBE_LIST);
		expect(rows(compactRows)).toBe(
			"• vibe sessions 1\n  ∷ ⟦g⟧ audit-worker 2t grok-4.5 Reported the registry diff",
		);
		// Expanded, even a tool that used to stay compact draws omp's card.
		list.setExpanded(true);
		expect(rows(compactRows)).not.toContain("vibe sessions 1");

		const stock = await boot("live", { settings: { compactVibeRows: false } });
		await beginRun(stock);
		await runTool(stock, "v1", "vibe_list", {}, VIBE_LIST);
		expect(rows(stock)).not.toContain("vibe sessions 1");
		expect(rows(stock)).toContain("audit-worker");
	});

	test("in Tern only the newest todo card stays open; the answer removes it", () =>
		inTern(async () => {
			const booted = await boot("live");
			await beginRun(booted);
			await runTool(booted, "t1", "todo", { op: "start" }, todoList("First"));
			expect(rows(booted)).toContain("First");

			await runTool(booted, "t2", "todo", { op: "done" }, todoList("Second"));
			expect(rows(booted)).not.toContain("First");
			expect(rows(booted)).toContain("Second");

			await endRun(booted);
			expect(rows(booted)).toBe("");
		}));

	test("outside Tern an older todo card stays open until the answer", async () => {
		const booted = await boot("live");
		await beginRun(booted);
		await runTool(booted, "t1", "todo", { op: "start" }, todoList("First"));
		await runTool(booted, "t2", "todo", { op: "done" }, todoList("Second"));
		expect(rows(booted)).toContain("First");
		expect(rows(booted)).toContain("Second");

		await endRun(booted);
		expect(rows(booted)).toBe("");
	});

	test("each live tool keeps its own newest card", async () => {
		const booted = await boot("live");
		await beginRun(booted);
		await runTool(booted, "t1", "todo", { op: "start" }, todoList("Listed"));
		await runTool(booted, "w1", "wait", {}, jobs("completed"));
		await runTool(booted, "g1", "grep", { pattern: "needle" });
		const text = rows(booted);
		expect(text).toContain("Listed");
		expect(text).toContain("Scout");
		expect(text).toContain("needle");
	});

	test("in Tern a new wait folds the previous wait card to its row", () =>
		inTern(async () => {
			const booted = await boot("live");
			await beginRun(booted);
			await runTool(booted, "w1", "wait", { i: "First poll" }, jobs("running"));
			expect(rows(booted)).toBe("ⓘ waiting on 1 job");

			await runTool(
				booted,
				"w2",
				"wait",
				{ i: "Second poll" },
				jobs("completed"),
			);
			const text = rows(booted);
			expect(text).not.toContain("waiting on 1 job");
			expect(text).toContain("Scout done");
		}));

	test("a live card folds to its row when the run ends in compact or on abort", async () => {
		const compact = await boot("compact");
		await beginRun(compact);
		await runTool(compact, "t1", "todo", { op: "start" }, todoList("Listed"));
		await endRun(compact);
		expect(rows(compact)).not.toContain("Listed");
		expect(rows(compact)).toContain("todo");

		const aborted = await boot("live");
		await beginRun(aborted);
		await runTool(aborted, "t1", "todo", { op: "start" }, todoList("Listed"));
		await endRun(aborted, "aborted");
		expect(rows(aborted)).not.toContain("Listed");
		expect(rows(aborted)).toContain("todo");
	});

	test("clear shows no live card", async () => {
		const booted = await boot("clear");
		await beginRun(booted);
		await runTool(booted, "t1", "todo", { op: "start" }, todoList("Listed"));
		expect(rows(booted)).toBe("");
	});

	test("a task row names its agents and stays after the answer", async () => {
		const booted = await boot("live");
		await beginRun(booted);
		await runTool(booted, "k1", "task", {
			tasks: [{ name: "Scout" }, { name: "Reviewer" }],
		});
		await endRun(booted);
		expect(rows(booted)).toBe("• task: Scout, Reviewer");
	});

	test("a single-task row names its agent", async () => {
		const booted = await boot("live");
		await beginRun(booted);
		await runTool(booted, "k1", "task", { agent: "explore", task: "Map it" });
		await endRun(booted);
		expect(rows(booted)).toBe("• task: explore");
	});

	describe("per-tool display choices", () => {
		const withTools = (mode: Mode, tools: Record<string, string>) =>
			boot(mode, { settings: { tools } });

		test("open keeps a tool's full card in every mode and after the answer", async () => {
			const booted = await withTools("live", { bash: "open" });
			await beginRun(booted);
			await runTool(
				booted,
				"b1",
				"bash",
				{ command: "echo hi" },
				textResult("hi-output"),
			);
			expect(rows(booted)).toContain("hi-output");
			await endRun(booted);
			expect(rows(booted)).toContain("hi-output");

			const cleared = await withTools("clear", { bash: "open" });
			await beginRun(cleared);
			await runTool(cleared, "b1", "bash", { command: "echo hi" });
			expect(rows(cleared)).toContain("echo hi");
		});

		test("rows folds even the newest wait card", async () => {
			const booted = await withTools("live", { wait: "rows" });
			await beginRun(booted);
			await runTool(booted, "w1", "wait", { i: "First poll" }, jobs("running"));
			expect(rows(booted)).toContain("wait: First poll · 1 job running");
			expect(rows(booted)).not.toContain("waiting on");
		});

		test("in Tern newest opens only the newest call of a row tool, and the answer hides it", () =>
			inTern(async () => {
				const booted = await withTools("live", { grep: "newest" });
				await beginRun(booted);
				await runTool(
					booted,
					"g1",
					"grep",
					{ pattern: "alpha" },
					textResult("a.ts:1:alpha-hit"),
				);
				expect(rows(booted)).toContain("alpha-hit");
				await runTool(
					booted,
					"g2",
					"grep",
					{ pattern: "beta" },
					textResult("b.ts:1:beta-hit"),
				);
				const text = rows(booted);
				expect(text).not.toContain("alpha-hit");
				expect(text).toContain("• grep");
				expect(text).toContain("beta-hit");
				await endRun(booted);
				expect(rows(booted)).toBe("");
			}));

		test("openRunningCall keeps the newest call's card until the next call starts", async () => {
			const booted = await boot("live", {
				settings: { openRunningCall: true },
			});
			await beginRun(booted);
			await runTool(
				booted,
				"b1",
				"bash",
				{ command: "echo first" },
				textResult("first-output"),
			);
			expect(rows(booted)).toContain("first-output");
			await runTool(
				booted,
				"g1",
				"grep",
				{ pattern: "beta" },
				textResult("b.ts:1:beta-hit"),
			);
			const text = rows(booted);
			expect(text).not.toContain("first-output");
			expect(text).toContain("echo first");
			expect(text).toContain("beta-hit");
			await endRun(booted);
			expect(rows(booted)).toBe("");
		});

		test("openRunningCall leaves clear quiet and open tools open", async () => {
			const cleared = await boot("clear", {
				settings: { openRunningCall: true },
			});
			await beginRun(cleared);
			await runTool(cleared, "b1", "bash", { command: "echo hi" });
			expect(rows(cleared)).toBe("");

			const open = await boot("live", {
				settings: { openRunningCall: true, tools: { bash: "open" } },
			});
			await beginRun(open);
			await runTool(
				open,
				"b1",
				"bash",
				{ command: "echo hi" },
				textResult("hi-output"),
			);
			await runTool(open, "g1", "grep", { pattern: "x" });
			expect(rows(open)).toContain("hi-output");
		});

		test("disableInTern leaves Tern to omp's own cards and keeps the terminal compact", async () => {
			await inTern(async () => {
				const booted = await boot("clear", {
					settings: { disableInTern: true },
				});
				await beginRun(booted);
				await runTool(booted, "g1", "grep", { pattern: "needle" });
				expect(rows(booted)).toContain("needle");
			});
			const terminal = await boot("clear", {
				settings: { disableInTern: true },
			});
			await beginRun(terminal);
			await runTool(terminal, "g1", "grep", { pattern: "needle" });
			expect(rows(terminal)).toBe("");
		});

		test("a device choice applies to writes to that device only", async () => {
			if (!parseXdUrl) return;
			const booted = await withTools("live", { github: "open" });
			await beginRun(booted);
			await runTool(booted, "x1", "write", {
				path: "xd://github",
				content: "{}",
			});
			await runTool(booted, "x2", "write", { path: "xd://lsp", content: "{}" });
			await endRun(booted);
			const text = rows(booted);
			expect(text).toContain("xd://github");
			expect(text).not.toContain("lsp");
		});
	});

	test("an audit barrier timeout still finalizes the run", async () => {
		const booted = await boot("live");
		await beginRun(booted);
		await runTool(booted, "g1", "grep", { pattern: "first" });
		expect(rows(booted)).toContain("grep: first");
		const barrier = spyOn(
			AuditLifecycle.prototype,
			"barrier",
		).mockResolvedValueOnce(false);
		try {
			await endRun(booted);
		} finally {
			barrier.mockRestore();
		}
		expect(rows(booted)).toBe("");
	});
	test("stale session_switch resolving after session_shutdown does not reload or refresh", async () => {
		const booted = await boot("live", {
			branch: [
				{ type: "message", message: { role: "user", content: "go" } },
				{
					type: "message",
					message: {
						role: "assistant",
						stopReason: "toolUse",
						content: [
							{
								type: "toolCall",
								id: "stale-call",
								name: "grep",
								arguments: { pattern: "x" },
							},
						],
					},
				},
				{
					type: "message",
					message: { role: "toolResult", toolCallId: "stale-call" },
				},
				{ type: "message", message: assistant("done") },
			],
		});
		const deferred = Promise.withResolvers<void>();
		const ready = spyOn(ModePolicy.prototype, "ready").mockImplementationOnce(
			() => deferred.promise,
		);
		const refreshCalls: string[][] = [];
		const originalRefresh = booted.context.ui.refreshTranscript;
		booted.context.ui.refreshTranscript = (ids) => {
			if (ids) refreshCalls.push([...ids]);
			originalRefresh(ids);
		};
		try {
			const pendingSwitch = dispatch(booted, {
				type: "session_switch",
				reason: "new",
			});
			await dispatch(booted, { type: "session_shutdown" });
			deferred.resolve();
			await pendingSwitch;
			expect(refreshCalls).toEqual([]);
		} finally {
			ready.mockRestore();
		}
	});
});
