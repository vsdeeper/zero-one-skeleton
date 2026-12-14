import dayjs from 'dayjs';
import type { SyncPreview } from '@/lib/api';
import { NEW_SNAPSHOT_LABEL } from '../constants';
import { formatSnapshotTime } from '../utils';
import type { NewerSide, SnapshotRow } from './types';

/** 比较本机库与云盘最新快照的修改时间，两侧都已知才给结论，避免误报 */
export function getNewerSide(preview?: SyncPreview): NewerSide {
  const local = preview?.localDbModified;
  const remote = preview?.latestSnapshotModified;
  if (!local || !remote) return null;
  if (dayjs(remote).isAfter(dayjs(local))) return 'remote';
  if (dayjs(remote).isBefore(dayjs(local))) return 'local';
  return null;
}

/**
 * 生成执行后的快照预览行（新 → 旧）：
 * 推送在顶部加一行本次新快照并标出将清理的旧快照，拉取标出将恢复的最新快照
 */
export function buildSnapshotRows(preview: SyncPreview, isPush: boolean): SnapshotRow[] {
  const rows = [...preview.snapshots].reverse().map((name): SnapshotRow => ({
    key: name,
    label: formatSnapshotTime(name),
    fileName: name,
    status: isPush
      ? preview.prunableSnapshots.includes(name)
        ? 'prune'
        : 'normal'
      : name === preview.latestSnapshot
        ? 'target'
        : 'normal',
  }));
  return isPush
    ? [{ key: 'new-snapshot', label: NEW_SNAPSHOT_LABEL, status: 'new' }, ...rows]
    : rows;
}
