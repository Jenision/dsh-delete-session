import type { SessionId } from '@deepseek-ai/dsh-session/types'

const REMOVAL_WAIT_TIMEOUT_MS = 150

interface RetainInfoSnapshot {
  readonly retainedBy?: {
    readonly mainView?: number
  }
}

interface SessionListSnapshot {
  readonly byId?: Record<string, RetainInfoSnapshot | undefined>
}

interface ObservableLike<T> {
  getSnapshot?: () => T
  subscribe?: (listener: () => void) => () => void
}

interface SessionsServiceLike {
  readonly list?: ObservableLike<SessionListSnapshot>
  retainInfo?: (id: SessionId) => ObservableLike<RetainInfoSnapshot> | undefined
}

interface WorkspaceItemLike {
  readonly workspaceId: string
  readonly sessionIds?: readonly string[]
}

interface WorkspacesServiceLike {
  readonly list?: ObservableLike<{
    readonly items?: readonly WorkspaceItemLike[]
  }>
}

interface UiWorkspaceServiceLike {
  startSession?: (workspaceId?: string) => void
}

export interface ClientContextLike {
  get(name: never): unknown
}

function getService<T>(ctx: ClientContextLike, name: string): T | undefined {
  return (ctx.get as (serviceName: string) => unknown)(name) as T | undefined
}

export function findSessionWorkspaceId(ctx: ClientContextLike, sessionId: SessionId): string | undefined {
  const workspaces = getService<WorkspacesServiceLike>(ctx, 'workspaces')
  const items = workspaces?.list?.getSnapshot?.()?.items
  if (!Array.isArray(items)) return undefined
  return items.find(item => Array.isArray(item.sessionIds) && item.sessionIds.includes(sessionId))?.workspaceId
}

export function isCurrentMainSession(ctx: ClientContextLike, sessionId: SessionId): boolean {
  const sessions = getService<SessionsServiceLike>(ctx, 'sessions')
  if (!sessions) return false
  const retainedViaInfo = sessions.retainInfo?.(sessionId)?.getSnapshot?.()?.retainedBy?.mainView ?? 0
  if (retainedViaInfo > 0) return true
  const retainedViaList = sessions.list?.getSnapshot?.()?.byId?.[sessionId]?.retainedBy?.mainView ?? 0
  return retainedViaList > 0
}

function waitForSessionListRemoval(
  sessions: SessionsServiceLike | undefined,
  sessionId: SessionId,
  timeoutMs: number,
): Promise<void> {
  const list = sessions?.list
  const getSnapshot = list?.getSnapshot
  const subscribe = list?.subscribe
  if (!getSnapshot || !subscribe) return Promise.resolve()
  if (getSnapshot()?.byId?.[sessionId] === undefined) return Promise.resolve()

  return new Promise<void>((resolve) => {
    let settled = false
    let unsubscribe: (() => void) | undefined
    const finish = (): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      unsubscribe?.()
      resolve()
    }
    const timer = setTimeout(finish, timeoutMs)
    unsubscribe = subscribe(() => {
      if (getSnapshot()?.byId?.[sessionId] === undefined) {
        finish()
      }
    })
    if (getSnapshot()?.byId?.[sessionId] === undefined) {
      finish()
    }
  })
}

function resolveAvailableWorkspaceId(ctx: ClientContextLike, preferredWorkspaceId?: string): string | undefined {
  if (!preferredWorkspaceId) return undefined
  const workspaces = getService<WorkspacesServiceLike>(ctx, 'workspaces')
  const items = workspaces?.list?.getSnapshot?.()?.items
  if (!Array.isArray(items)) return preferredWorkspaceId
  return items.some(item => item.workspaceId === preferredWorkspaceId) ? preferredWorkspaceId : undefined
}

/**
 * After a session is permanently deleted, navigate back to the home / new-session
 * view if that session is still the active main-view selection.
 */
export async function navigateHomeAfterDelete(
  ctx: ClientContextLike,
  sessionId: SessionId,
  preferredWorkspaceId?: string,
  waitTimeoutMs = REMOVAL_WAIT_TIMEOUT_MS,
): Promise<boolean> {
  if (!isCurrentMainSession(ctx, sessionId)) return false

  const sessions = getService<SessionsServiceLike>(ctx, 'sessions')
  await waitForSessionListRemoval(sessions, sessionId, waitTimeoutMs)

  // Re-check in case the user switched to another session while waiting.
  if (!isCurrentMainSession(ctx, sessionId)) return false

  const uiWorkspace = getService<UiWorkspaceServiceLike>(ctx, 'uiWorkspace')
  if (typeof uiWorkspace?.startSession !== 'function') return false

  const targetWorkspaceId = resolveAvailableWorkspaceId(ctx, preferredWorkspaceId)
  uiWorkspace.startSession(targetWorkspaceId)
  return true
}
