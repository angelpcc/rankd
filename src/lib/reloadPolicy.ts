/** A failed chunk may indicate a deployment; never reload offline or in a loop. */
export function shouldReloadChunk(online: boolean, lastReload: string | null, now: number): boolean {
  if (!online) return false;
  if (lastReload === null) return true;
  const last = Number(lastReload);
  return !Number.isFinite(last) || now - last >= 60_000;
}
