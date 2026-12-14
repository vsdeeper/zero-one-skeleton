import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SyncPreview } from '@/lib/api';
import SyncConfirmModal from './SyncConfirmModal';

const preview: SyncPreview = {
  remoteDir: 'D:/cloud',
  remoteDirExists: true,
  localDbModified: '2026-01-01T00:00:00Z',
  snapshots: ['app-20260102-1000.db'],
  latestSnapshot: 'app-20260102-1000.db',
  latestSnapshotModified: '2026-01-02T00:00:00Z',
  prunableSnapshots: [],
  snapshotKeep: 3,
};

function renderModal(direction: 'push' | 'pull') {
  return render(
    <SyncConfirmModal
      open
      direction={direction}
      preview={preview}
      loading={false}
      submitting={false}
      onCancel={vi.fn()}
      onConfirm={vi.fn()}
    />,
  );
}

describe('SyncConfirmModal', () => {
  it('云盘比本机新时，推送在「较新」上给出警告', async () => {
    renderModal('push');
    await userEvent.hover(await screen.findByText('较新'));
    expect(
      await screen.findByText('云盘快照比本机新，推送前请确认不需要先拉取'),
    ).toBeInTheDocument();
  });

  it('云盘比本机新时，拉取不告警', async () => {
    renderModal('pull');
    await userEvent.hover(await screen.findByText('较新'));
    expect(
      screen.queryByText('云盘快照比本机新，推送前请确认不需要先拉取'),
    ).not.toBeInTheDocument();
  });

  it('对比本机与云盘，并标出较新一侧', async () => {
    renderModal('pull');
    expect(await screen.findByText('本机数据库')).toBeInTheDocument();
    expect(screen.getByText('云盘最新快照')).toBeInTheDocument();
    expect(screen.getByText('较新')).toBeInTheDocument();
  });

  it('推送时快照列表预览本次新增', async () => {
    renderModal('push');
    expect(await screen.findByText('本次推送生成')).toBeInTheDocument();
    expect(screen.getByText('新增')).toBeInTheDocument();
  });

  it('拉取时标出将恢复的快照', async () => {
    renderModal('pull');
    expect(await screen.findByText('将恢复')).toBeInTheDocument();
    expect(screen.queryByText('本次推送生成')).not.toBeInTheDocument();
  });
});
