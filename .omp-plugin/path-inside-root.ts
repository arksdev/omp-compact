import { win32 } from "node:path";

/**
 * Segment-exact containment of an absolute path inside a root directory.
 *
 * Single definition for the plugin (audit confinement + config path
 * acceptance) so the two call sites cannot drift.
 *
 * ## Contract (POSIX and Windows absolutes)
 *
 * Both sides must already be normalized absolute paths (typically
 * `resolve` / realpath / canonical forms). Trailing slashes on the root
 * are ignored; a path equal to the root counts as inside. Lexical only —
 * callers supply canonical forms when symlink/junction escape must be closed.
 *
 * Fail-closed: any path that cannot be proven inside the root is outside,
 * including relative paths, empty strings, and cross-dialect pairs (POSIX vs
 * Windows). Prefix-boundary safe: `/foo/barbaz` is not inside `/foo/bar`,
 * and `C:\Users2\x` is not inside `C:\Users`.
 */

const WIN_DRIVE_ABS = /^[A-Za-z]:[/\\]/;
const WIN_UNC_ABS = /^\\\\[^\\]/;

function isWindowsAbsolute(value: string): boolean {
	return WIN_DRIVE_ABS.test(value) || WIN_UNC_ABS.test(value);
}

function isPosixInsideRoot(path: string, root: string): boolean {
	let end = root.length;
	while (end > 1 && root.charCodeAt(end - 1) === 47) end--;
	const base = root.slice(0, end);
	if (path === base) return true;
	if (base === "/") return path.charCodeAt(0) === 47 && path.length > 1;
	return path.startsWith(base) && path.charCodeAt(base.length) === 47;
}

function isWin32InsideRoot(path: string, root: string): boolean {
	const normPath = win32.normalize(path).toLowerCase();
	const normRoot = win32.normalize(root).toLowerCase();
	const pathRoot = win32.parse(normPath).root;
	const rootRoot = win32.parse(normRoot).root;
	if (!pathRoot || pathRoot !== rootRoot) return false;
	const rel = win32.relative(normRoot, normPath);
	if (rel === "") return true;
	if (rel === ".." || rel.startsWith("..\\") || rel.startsWith("../"))
		return false;
	return !win32.isAbsolute(rel);
}

/**
 * True when `path` is the root itself or a path strictly under it at a
 * directory-segment boundary.
 */
export function isPathInsideRoot(path: string, root: string): boolean {
	if (path.charCodeAt(0) === 47 && root.charCodeAt(0) === 47) {
		return isPosixInsideRoot(path, root);
	}
	if (isWindowsAbsolute(path) && isWindowsAbsolute(root)) {
		return isWin32InsideRoot(path, root);
	}
	return false;
}
