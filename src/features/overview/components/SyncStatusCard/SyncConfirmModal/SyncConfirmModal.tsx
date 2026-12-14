import { Button, Flex, Modal, Spin, Tooltip, Typography } from 'antd';
import type { SyncPreview } from '@/lib/api';
import {
  CANCEL_TEXT,
  DISABLED_NO_SOURCE,
  DISABLED_REMOTE_MISSING,
  EMPTY_TEXT,
  PULL_LOCAL_NEWER_HINT,
  PULL_HINT,
  PULL_MODAL_TITLE,
  PULL_TEXT,
  PUSH_HINT,
  PUSH_MODAL_TITLE,
  PUSH_REMOTE_NEWER_HINT,
  PUSH_TEXT,
  SNAPSHOT_LIST_LABEL,
} from '../constants';
import ModalTitle from './components/ModalTitle';
import SnapshotPreviewList from './components/SnapshotPreviewList';
import SyncCompare from './components/SyncCompare';
import type { Direction } from './types';
import { buildSnapshotRows, getNewerSide } from './utils';
import styles from './SyncConfirmModal.module.css';

type Props = {
  open: boolean;
  direction: Direction;
  preview?: SyncPreview;
  loading: boolean;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** 同步确认弹窗：展示本机与云盘新旧、执行后的快照变化，确认后才真正执行 */
export default function SyncConfirmModal({
  open,
  direction,
  preview,
  loading,
  submitting,
  onCancel,
  onConfirm,
}: Props) {
  const isPush = direction === 'push';
  const remoteReady = preview?.remoteDirExists !== false;
  const hasPullSource = Boolean(preview?.latestSnapshot);
  const confirmDisabled = loading || submitting || !remoteReady || (!isPush && !hasPullSource);

  // 禁用原因：仅在需要解释的阻断态返回，加载/同步中由按钮自身反馈，不弹提示
  const disabledReason = !remoteReady
    ? DISABLED_REMOTE_MISSING
    : !isPush && !hasPullSource
      ? DISABLED_NO_SOURCE
      : null;

  const newer = getNewerSide(preview);
  // 只在目标一侧更新时提示：推送怕盖掉云盘较新的快照，拉取怕盖掉本机较新的数据
  const conflictHint =
    isPush && newer === 'remote'
      ? PUSH_REMOTE_NEWER_HINT
      : !isPush && newer === 'local'
        ? PULL_LOCAL_NEWER_HINT
        : null;

  return (
    <Modal
      open={open}
      title={
        <ModalTitle
          title={isPush ? PUSH_MODAL_TITLE : PULL_MODAL_TITLE}
          hint={isPush ? PUSH_HINT : PULL_HINT}
          remoteDir={preview?.remoteDir}
        />
      }
      mask={{ closable: !submitting }}
      onCancel={onCancel}
      footer={
        <Flex justify="end" gap={8}>
          <Button onClick={onCancel} disabled={submitting}>
            {CANCEL_TEXT}
          </Button>
          <Tooltip title={disabledReason}>
            <span className={styles.confirmWrap}>
              <Button
                type="primary"
                loading={submitting}
                disabled={confirmDisabled}
                onClick={onConfirm}
              >
                {isPush ? PUSH_TEXT : PULL_TEXT}
              </Button>
            </span>
          </Tooltip>
        </Flex>
      }
    >
      <Flex vertical gap={20} className={styles.content}>
        <SyncCompare
          direction={direction}
          localTime={preview?.localDbModified}
          remoteTime={preview?.latestSnapshotModified}
          newer={newer}
          conflictHint={conflictHint}
        />

        {loading ? (
          <Flex justify="center" className={styles.loading}>
            <Spin />
          </Flex>
        ) : null}

        {preview && preview.remoteDirExists ? (
          <Flex vertical gap={8}>
            <Typography.Text type="secondary" className={styles.blockTitle}>
              {SNAPSHOT_LIST_LABEL}
            </Typography.Text>
            {isPush || preview.snapshots.length > 0 ? (
              <SnapshotPreviewList rows={buildSnapshotRows(preview, isPush)} />
            ) : (
              <Typography.Text type="secondary">{EMPTY_TEXT}</Typography.Text>
            )}
          </Flex>
        ) : null}
      </Flex>
    </Modal>
  );
}
