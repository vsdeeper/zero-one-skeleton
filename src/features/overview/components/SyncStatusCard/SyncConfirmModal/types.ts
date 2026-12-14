/** 同步方向 */
export type Direction = 'push' | 'pull';

/** 本机库与云盘最新快照谁更新；任一侧时间未知或相同时为 null */
export type NewerSide = 'local' | 'remote' | null;

/** 快照预览行状态：new 本次推送将生成、prune 推送后将清理、target 拉取将恢复 */
export type SnapshotRowStatus = 'new' | 'prune' | 'target' | 'normal';

export type SnapshotRow = {
  key: string;
  label: string;
  /** 原始快照文件名，本次推送生成的行没有 */
  fileName?: string;
  status: SnapshotRowStatus;
};
