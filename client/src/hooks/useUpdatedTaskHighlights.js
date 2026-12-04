import { useEffect, useRef, useState } from 'react';

export function useUpdatedTaskHighlights(tasks, scopeKey) {
  const [highlightedIds, setHighlightedIds] = useState(() => new Set());
  const prevSnapshotsRef = useRef(null);
  const lastScopeKeyRef = useRef(scopeKey);
  const timersRef = useRef(new Map());

  useEffect(() => {
    if (!tasks) return;

    const currentMap = new Map(tasks.map((task) => [task._id, task.updatedAt]));

    if (lastScopeKeyRef.current !== scopeKey || prevSnapshotsRef.current === null) {
      lastScopeKeyRef.current = scopeKey;
      prevSnapshotsRef.current = currentMap;
      return;
    }

    const prevMap = prevSnapshotsRef.current;
    const changedIds = [];

    for (const task of tasks) {
      const prevUpdatedAt = prevMap.get(task._id);
      if (prevUpdatedAt === undefined || prevUpdatedAt !== task.updatedAt) {
        changedIds.push(task._id);
      }
    }

    prevSnapshotsRef.current = currentMap;

    if (changedIds.length > 0) {
      setHighlightedIds((prev) => {
        const next = new Set(prev);
        for (const id of changedIds) {
          next.add(id);
        }
        return next;
      });

      for (const id of changedIds) {
        const existingTimer = timersRef.current.get(id);
        if (existingTimer) {
          clearTimeout(existingTimer);
        }
        const timerId = setTimeout(() => {
          setHighlightedIds((prev) => {
            if (!prev.has(id)) return prev;
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
          timersRef.current.delete(id);
        }, 2200);
        timersRef.current.set(id, timerId);
      }
    }
  }, [tasks, scopeKey]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        clearTimeout(timerId);
      }
      timers.clear();
    };
  }, []);

  return highlightedIds;
}
