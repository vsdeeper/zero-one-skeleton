import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { Flex } from 'antd';
import { LOCAL_DB_TIME_LABEL, REMOTE_SNAPSHOT_TIME_LABEL } from '../../../constants';
import type { Direction, NewerSide } from '../../types';
import SidePanel from './components/SidePanel';
import styles from './SyncCompare.module.css';

type Props = {
  direction: Direction;
  localTime?: string | null;
  remoteTime?: string | null;
  newer: NewerSide;
  /** 被覆盖的一侧更新时的提示，有值时较新一侧转为警告态 */
  conflictHint?: string | null;
};

/** 本机 / 云盘对比：箭头指向数据流向 */
export default function SyncCompare({
  direction,
  localTime,
  remoteTime,
  newer,
  conflictHint,
}: Props) {
  const isPush = direction === 'push';
  const Arrow = isPush ? ArrowRightOutlined : ArrowLeftOutlined;

  return (
    <Flex gap={12}>
      <SidePanel
        label={LOCAL_DB_TIME_LABEL}
        time={localTime}
        newer={newer === 'local'}
        warning={newer === 'local' ? conflictHint : null}
      />
      <Arrow className={styles.arrow} />
      <SidePanel
        label={REMOTE_SNAPSHOT_TIME_LABEL}
        time={remoteTime}
        newer={newer === 'remote'}
        warning={newer === 'remote' ? conflictHint : null}
      />
    </Flex>
  );
}
