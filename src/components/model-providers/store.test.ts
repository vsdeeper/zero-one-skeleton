import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getSettingMock, setSettingMock } = vi.hoisted(() => ({
  getSettingMock: vi.fn(),
  setSettingMock: vi.fn(),
}));

vi.mock('@/lib/store/settings-store', () => ({
  getSetting: getSettingMock,
  setSetting: setSettingMock,
}));

import {
  getProvidersSettings,
  hydrateProvidersSettings,
  removeProviderEntry,
  setProvidersSettings,
  upsertProviderEntry,
} from './store';

describe('providers store', () => {
  beforeEach(() => {
    getSettingMock.mockReset();
    setSettingMock.mockReset().mockResolvedValue(undefined);
  });

  it('非法结构回落空列表', async () => {
    getSettingMock.mockResolvedValue({ items: 'bad' });
    await hydrateProvidersSettings();
    expect(getProvidersSettings()).toEqual({ items: [] });
  });

  it('合法结构 hydrate 后可读', async () => {
    getSettingMock.mockResolvedValue({
      items: [{ id: 'deepseek', models: null }],
    });
    await hydrateProvidersSettings();
    expect(getProvidersSettings().items).toEqual([{ id: 'deepseek', models: null }]);
  });

  it('upsert 与 remove 写盘', async () => {
    getSettingMock.mockResolvedValue({ items: [] });
    await hydrateProvidersSettings();

    await upsertProviderEntry({ id: 'deepseek', models: null });
    expect(setSettingMock).toHaveBeenCalledWith('providers', {
      items: [{ id: 'deepseek', models: null }],
    });

    await removeProviderEntry('deepseek');
    expect(setSettingMock).toHaveBeenLastCalledWith('providers', { items: [] });
  });

  it('setProvidersSettings 整组替换', async () => {
    await setProvidersSettings({
      items: [{ id: 'deepseek', models: [] }],
    });
    expect(getProvidersSettings().items).toHaveLength(1);
    expect(setSettingMock).toHaveBeenCalled();
  });
});
