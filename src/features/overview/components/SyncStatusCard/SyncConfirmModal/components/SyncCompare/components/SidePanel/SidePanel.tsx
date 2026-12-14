import { Flex, Tag, Tooltip, Typography } from 'antd';
import { formatDateTime, formatRelativeTime } from '@/utils/datetime';
import { EMPTY_TEXT, NEWER_TAG } from '../../../../../constants';
import styles from './SidePanel.module.css';

type Props = {
  label: string;
  time?: string | null;
  newer: boolean;
  /** 较新数据将被覆盖时的提示，悬停「较新」查看 */
  warning?: string | null;
};

/** 对比的一侧：标签、修改时间与相对时间，较新一侧带标记，将被覆盖时转为警告态 */
export default function SidePanel({ label, time, newer, warning }: Props) {
  return (
    <Flex vertical gap={4} className={`${styles.panel} ${warning ? styles.panelWarning : ''}`}>
      <Flex align="center" justify="space-between" gap={8}>
        <Typography.Text type="secondary" className={styles.small}>
          {label}
        </Typography.Text>
        {newer ? (
          <Tooltip title={warning}>
            <Tag color={warning ? 'warning' : 'processing'}>{NEWER_TAG}</Tag>
          </Tooltip>
        ) : null}
      </Flex>
      <Typography.Text strong>{time ? formatDateTime(time) : EMPTY_TEXT}</Typography.Text>
      {time ? (
        <Typography.Text type="secondary" className={styles.small}>
          {formatRelativeTime(time)}
        </Typography.Text>
      ) : null}
    </Flex>
  );
}
