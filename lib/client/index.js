window.__ModuleLoader__.load({id:"dsh-delete-session",factory:require=>{var module={exports:{}};var exports=module.exports;
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _deepseek_ai_dsh_client_store = require("@deepseek-ai/dsh-client-store");
let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
let react = require("react");
let react_jsx_runtime = require("react/jsx-runtime");
/** Document-relative route addressed by the browser client. */
const SESSION_DELETE_ROUTE = "/api/session.delete".slice(1);
// src/client/DeleteDialog.tsx
const DELETE_TIMEOUT_MS = 15e3;
function DeleteSessionDialog({ useDeleteRequest, dismiss, onDeleted, t }) {
	const request = useDeleteRequest((state) => state);
	if (request === null) return null;
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DeleteConfirmForm, {
		request,
		dismiss,
		onDeleted,
		t
	}, request.sessionId);
}
function DeleteConfirmForm({ request, dismiss, onDeleted, t }) {
	const [deleting, setDeleting] = (0, react.useState)(false);
	const [error, setError] = (0, react.useState)(null);
	const mountedRef = (0, react.useRef)(true);
	const abortRef = (0, react.useRef)(null);
	(0, react.useEffect)(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
			abortRef.current?.abort();
		};
	}, []);
	const close = () => {
		if (deleting) return;
		dismiss();
	};
	const confirm = async () => {
		if (deleting) return;
		setDeleting(true);
		setError(null);
		const controller = new AbortController();
		abortRef.current = controller;
		const timeoutId = setTimeout(() => controller.abort("timeout"), DELETE_TIMEOUT_MS);
		try {
			const response = await fetch(SESSION_DELETE_ROUTE, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ sessionId: request.sessionId }),
				signal: controller.signal
			});
			if (!response.ok) {
				let message = t("dialog.errorGeneric");
				try {
					const data = await response.json();
					if (data?.code === "SESSION_RUNNING") message = t("dialog.errorRunning");
					else if (data?.code === "DELETE_IN_PROGRESS") message = t("dialog.errorInProgress");
					else if (data?.code === "INVALID_SESSION_ID") message = t("dialog.errorInvalidId");
					else if (data?.error) message = data.error;
				} catch {}
				if (mountedRef.current) {
					setError(message);
					setDeleting(false);
				}
				return;
			}
			if (mountedRef.current) {
				setDeleting(false);
				onDeleted?.(request.sessionId, request.workspaceId);
				dismiss();
			}
		} catch (err) {
			if (!mountedRef.current) return;
			setDeleting(false);
			if (controller.signal.aborted && controller.signal.reason === "timeout") setError(t("dialog.errorTimeout"));
			else setError(err instanceof Error ? err.message : t("dialog.errorGeneric"));
		} finally {
			clearTimeout(timeoutId);
			if (abortRef.current === controller) abortRef.current = null;
		}
	};
	const title = request.displayTitle || String(request.sessionId);
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(_deepseek_ai_dsh_client_ui_primitives.Modal, {
		open: true,
		onClose: close,
		closeLabel: t("dialog.close"),
		title: t("dialog.title"),
		description: t("dialog.description", { title }),
		footer: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
			variant: "outline",
			disabled: deleting,
			onClick: close,
			children: t("dialog.cancel")
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
			variant: "outline",
			disabled: deleting,
			style: {
				color: "var(--color-danger, #dc2626)",
				"--dsh-button-outline-color": "var(--color-danger, #dc2626)"
			},
			onClick: () => {
				confirm();
			},
			children: deleting ? t("dialog.deleting") : t("dialog.confirm")
		})] }),
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			style: {
				fontSize: "12px",
				opacity: .72,
				marginBottom: error ? "8px" : "0"
			},
			children: t("dialog.sessionId", { sessionId: String(request.sessionId) })
		}), error !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			role: "alert",
			style: {
				color: "var(--color-danger, #dc2626)",
				fontSize: "13px",
				marginTop: "6px"
			},
			children: error
		})]
	});
}
// src/client/locales.ts
const NS = "delete-session";
const zh = {
	"menu.delete": "永久删除对话…",
	"dialog.title": "永久删除对话",
	"dialog.description": "确定要永久删除对话「{title}」吗？此操作将从磁盘移除会话日志与缓存，且无法恢复。",
	"dialog.sessionId": "会话 ID：{sessionId}",
	"dialog.confirm": "确认删除",
	"dialog.deleting": "正在删除…",
	"dialog.cancel": "取消",
	"dialog.close": "关闭",
	"dialog.errorRunning": "该对话正在运行中，请先停止后再删除。",
	"dialog.errorInProgress": "该对话正在删除中，请勿重复操作。",
	"dialog.errorInvalidId": "无效的会话 ID，无法删除。",
	"dialog.errorTimeout": "删除请求超时，请检查服务状态后重试。",
	"dialog.errorGeneric": "删除对话失败，请重试。"
};
const en = {
	"menu.delete": "Delete permanently…",
	"dialog.title": "Delete conversation permanently",
	"dialog.description": "Are you sure you want to permanently delete \"{title}\"? This removes the session logs and cache from disk and cannot be undone.",
	"dialog.sessionId": "Session ID: {sessionId}",
	"dialog.confirm": "Delete permanently",
	"dialog.deleting": "Deleting…",
	"dialog.cancel": "Cancel",
	"dialog.close": "Close",
	"dialog.errorRunning": "This conversation is currently running. Please stop it first.",
	"dialog.errorInProgress": "Deletion is already in progress for this conversation.",
	"dialog.errorInvalidId": "Invalid session ID. Unable to delete.",
	"dialog.errorTimeout": "Delete request timed out. Please try again.",
	"dialog.errorGeneric": "Failed to delete conversation. Please try again."
};
// src/client/navigation.ts
const REMOVAL_WAIT_TIMEOUT_MS = 150;
function getService(ctx, name) {
	return ctx.get(name);
}
function findSessionWorkspaceId(ctx, sessionId) {
	const items = getService(ctx, "workspaces")?.list?.getSnapshot?.()?.items;
	if (!Array.isArray(items)) return void 0;
	return items.find((item) => Array.isArray(item.sessionIds) && item.sessionIds.includes(sessionId))?.workspaceId;
}
function isCurrentMainSession(ctx, sessionId) {
	const sessions = getService(ctx, "sessions");
	if (!sessions) return false;
	if ((sessions.retainInfo?.(sessionId)?.getSnapshot?.()?.retainedBy?.mainView ?? 0) > 0) return true;
	return (sessions.list?.getSnapshot?.()?.byId?.[sessionId]?.retainedBy?.mainView ?? 0) > 0;
}
function waitForSessionListRemoval(sessions, sessionId, timeoutMs) {
	const list = sessions?.list;
	const getSnapshot = list?.getSnapshot;
	const subscribe = list?.subscribe;
	if (!getSnapshot || !subscribe) return Promise.resolve();
	if (getSnapshot()?.byId?.[sessionId] === void 0) return Promise.resolve();
	return new Promise((resolve) => {
		let settled = false;
		let unsubscribe;
		const finish = () => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			unsubscribe?.();
			resolve();
		};
		const timer = setTimeout(finish, timeoutMs);
		unsubscribe = subscribe(() => {
			if (getSnapshot()?.byId?.[sessionId] === void 0) finish();
		});
		if (getSnapshot()?.byId?.[sessionId] === void 0) finish();
	});
}
function resolveAvailableWorkspaceId(ctx, preferredWorkspaceId) {
	if (!preferredWorkspaceId) return void 0;
	const items = getService(ctx, "workspaces")?.list?.getSnapshot?.()?.items;
	if (!Array.isArray(items)) return preferredWorkspaceId;
	return items.some((item) => item.workspaceId === preferredWorkspaceId) ? preferredWorkspaceId : void 0;
}
/**
* After a session is permanently deleted, navigate back to the home / new-session
* view if that session is still the active main-view selection.
*/
async function navigateHomeAfterDelete(ctx, sessionId, preferredWorkspaceId, waitTimeoutMs = REMOVAL_WAIT_TIMEOUT_MS) {
	if (!isCurrentMainSession(ctx, sessionId)) return false;
	await waitForSessionListRemoval(getService(ctx, "sessions"), sessionId, waitTimeoutMs);
	if (!isCurrentMainSession(ctx, sessionId)) return false;
	const uiWorkspace = getService(ctx, "uiWorkspace");
	if (typeof uiWorkspace?.startSession !== "function") return false;
	const targetWorkspaceId = resolveAvailableWorkspaceId(ctx, preferredWorkspaceId);
	uiWorkspace.startSession(targetWorkspaceId);
	return true;
}
// src/client/index.ts
const inject = [
	"slots",
	"locale",
	"contextMenus"
];
function apply(ctx) {
	const deleteRequest = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)(null);
	ctx.effect(() => ctx.locale.register(NS, {
		zh,
		en
	}), "delete-session: locale");
	const t = ctx.locale.bind(NS);
	ctx.slots.inject("contextMenu.icon", function* () {
		yield ctx.slots.register({
			name: "contextMenu.icon",
			key: "delete-session.trash"
		}, _deepseek_ai_dsh_client_ui_primitives.IconTrashOutlineRegular);
	});
	ctx.effect(() => ctx.contextMenus.register({
		id: "delete-session.delete",
		target: "session",
		order: 650,
		observe: () => [ctx.locale],
		resolve: (target) => [{
			id: "delete",
			label: t("menu.delete"),
			icon: { key: "delete-session.trash" },
			danger: true,
			separatorBefore: true,
			afterContent: true,
			run: () => {
				deleteRequest.set({
					sessionId: target.sessionId,
					displayTitle: target.displayTitle,
					workspaceId: findSessionWorkspaceId(ctx, target.sessionId)
				});
			}
		}]
	}), "delete-session: session menu item");
	ctx.slots.inject("shell.overlay", () => ctx.slots.register({
		name: "shell.overlay",
		id: "delete-session.confirm-dialog",
		locale: NS,
		inject: () => ({
			hooks: { deleteRequest },
			dismiss: () => {
				deleteRequest.set(null);
			},
			onDeleted: (sessionId, workspaceId) => {
				navigateHomeAfterDelete(ctx, sessionId, workspaceId);
			}
		})
	}, DeleteSessionDialog));
}
exports.apply = apply;
exports.inject = inject;

return module.exports}});
