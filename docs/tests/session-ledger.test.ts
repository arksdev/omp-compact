import { describe, expect, test } from "bun:test";
import type { ToolDisplay } from "../../.omp-plugin/config";
import { DEFAULT_RUN_MODE } from "../../.omp-plugin/mode-policy";
import { SessionLedger } from "../../.omp-plugin/session-ledger";

function ledgerWith(tools: Record<string, ToolDisplay>) {
	const ledger = new SessionLedger({
		restoredMode: () => DEFAULT_RUN_MODE,
		displayPaths: () => ({ cwd: "", enabled: false }),
	});
	const run = ledger.beginRun(() => ({ ...DEFAULT_RUN_MODE, tools }));
	ledger.startCall("b1", "bash", { command: "git commit -m change" });
	ledger.setGit("b1", {
		version: 1,
		toolCallId: "b1",
		subcommand: "commit",
		text: "git commit abc1234 change",
		isError: false,
	});
	ledger.startCall("w1", "write", { path: "a.ts", content: "x" });
	ledger.setMutations("w1", [
		{
			version: 1,
			toolCallId: "w1",
			toolName: "write",
			path: "a.ts",
			added: 1,
			removed: 0,
			exact: true,
		},
	]);
	ledger.finalizeRun(run, "filtered");
	return { ledger, run };
}

describe("Git summary anchor", () => {
	test("the run's last evidence call carries the commit summary", () => {
		const { ledger, run } = ledgerWith({});
		const projection = ledger.projection(run);
		expect(projection?.hashes).toEqual(["abc1234"]);
		expect(projection?.anchor?.id).toBe("w1");
	});

	test("a call shown as omp's full card never anchors it, so the summary survives", () => {
		// The open write card cannot carry the summary row; the commit's own
		// row takes it instead.
		const { ledger, run } = ledgerWith({ write: "open" });
		const projection = ledger.projection(run);
		expect(projection?.hashes).toEqual(["abc1234"]);
		expect(projection?.anchor?.id).toBe("b1");
	});
});

describe("Long provider toolCallId", () => {
	test("accepts and restores Gemini signature-carrying toolCallIds beyond 256 chars", () => {
		const payload = Buffer.from(
			JSON.stringify({
				id: "call_17141881223775906640",
				signature: "A".repeat(420),
			}),
		).toString("base64");
		const geminiId = `call_gemini_${payload}|fc_call_gemini_${payload}`;
		expect(geminiId.length).toBeGreaterThan(700);

		const ledger = new SessionLedger({
			restoredMode: () => DEFAULT_RUN_MODE,
			displayPaths: () => ({ cwd: "", enabled: false }),
		});
		const run = ledger.beginRun(() => DEFAULT_RUN_MODE);
		const started = ledger.startCall(geminiId, "edit", {
			path: "src/app.ts",
		});
		expect(started?.id).toBe(geminiId);
		expect(
			ledger.setMutations(geminiId, [
				{
					version: 1,
					toolCallId: geminiId,
					toolName: "edit",
					path: "src/app.ts",
					added: 2,
					removed: 1,
					exact: true,
				},
			]),
		).toBe(true);
		ledger.finalizeRun(run, "filtered");

		const restored = new SessionLedger({
			restoredMode: () => DEFAULT_RUN_MODE,
			displayPaths: () => ({ cwd: "", enabled: false }),
		});
		const restoredIds = restored.restore([
			{ type: "message", message: { role: "user", content: "fix" } },
			{
				type: "custom",
				customType: "tool_execution_start",
				data: {
					toolCallId: geminiId,
					toolName: "read",
					args: { path: "a.ts" },
				},
			},
			{
				type: "message",
				message: {
					role: "assistant",
					stopReason: "stop",
					content: [{ type: "text", text: "done" }],
				},
			},
		]);
		expect(restoredIds).toEqual([geminiId]);
		expect(restored.call(geminiId)?.run.phase).toBe("filtered");
	});

	test("accepts and restores multi-100KB Gemini thoughtSignature toolCallIds (>16384 chars)", () => {
		const payload = Buffer.from(
			JSON.stringify({
				id: "call_10756000000000000000",
				signature: "C".repeat(42_000),
			}),
		).toString("base64");
		const geminiId = `call_gemini_${payload}|fc_call_gemini_${payload}`;
		expect(geminiId.length).toBeGreaterThan(110_000);

		const ledger = new SessionLedger({
			restoredMode: () => DEFAULT_RUN_MODE,
			displayPaths: () => ({ cwd: "", enabled: false }),
		});
		const run = ledger.beginRun(() => DEFAULT_RUN_MODE);
		expect(ledger.startCall(geminiId, "write", { path: "a.ts" })?.id).toBe(
			geminiId,
		);
		ledger.finalizeRun(run, "filtered");

		const restored = new SessionLedger({
			restoredMode: () => DEFAULT_RUN_MODE,
			displayPaths: () => ({ cwd: "", enabled: false }),
		});
		const restoredIds = restored.restore([
			{ type: "message", message: { role: "user", content: "fix" } },
			{
				type: "custom",
				customType: "tool_execution_start",
				data: {
					toolCallId: geminiId,
					toolName: "grep",
					args: { pattern: "needle" },
				},
			},
			{
				type: "message",
				message: {
					role: "assistant",
					stopReason: "stop",
					content: [{ type: "text", text: "done" }],
				},
			},
		]);
		expect(restoredIds).toEqual([geminiId]);
		expect(restored.call(geminiId)?.run.phase).toBe("filtered");
	});
});
