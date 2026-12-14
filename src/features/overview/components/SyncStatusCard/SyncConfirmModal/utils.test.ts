import { describe, expect, it } from 'vitest';
import type { SyncPreview } from '@/lib/api';
import { buildSnapshotRows, getNewerSide } from './utils';

const preview: SyncPreview = {
  remoteDir: 'D:/cloud',
  remoteDirExists: true,
  localDbModified: '2026-01-01T00:00:00Z',
  snapshots: ['app-20260101-1000.db', 'app-20260102-1000.db'],
  latestSnapshot: 'app-20260102-1000.db',
  latestSnapshotModified: '2026-01-02T00:00:00Z',
  prunableSnapshots: ['app-20260101-1000.db'],
  snapshotKeep: 3,
};

describe('getNewerSide', () => {
  it('两侧时间都已知时给出较新一侧', () => {
    expect(getNewerSide(preview)).toBe('remote');
    expect(getNewerSide({ ...preview, localDbModified: '2026-01-03T00:00:00Z' })).toBe('local');
  });

  it('任一侧未知或时间相同时不下结论', () => {
    expect(getNewerSide(undefined)).toBeNull();
    expect(getNewerSide({ ...preview, localDbModified: null })).toBeNull();
    expect(
      getNewerSide({ ...preview, localDbModified: preview.latestSnapshotModified }),
    ).toBeNull();
  });
});

describe('buildSnapshotRows', () => {
  it('推送：顶部加本次新快照，按新到旧排列并标出将清理', () => {
    const rows = buildSnapshotRows(preview, true);
    expect(rows.map((row) => row.status)).toEqual(['new', 'normal', 'prune']);
    expect(rows[1].fileName).toBe('app-20260102-1000.db');
  });

  it('拉取：只标出将恢复的最新快照', () => {
    const rows = buildSnapshotRows(preview, false);
    expect(rows.map((row) => row.status)).toEqual(['target', 'normal']);
  });
});
