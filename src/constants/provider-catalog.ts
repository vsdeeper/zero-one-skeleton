import type { ProviderModel } from '@/types/provider';

/** 内置供应商目录项：供添加下拉与默认模型元数据，不自动写入 settings */
export type ProviderCatalogItem = {
  id: string;
  label: string;
  baseUrl: string;
  supportsListModels: boolean;
  defaultModels: ProviderModel[];
};

const DEEPSEEK_DEFAULT_MODELS: ProviderModel[] = [
  {
    id: 'deepseek-chat',
    displayName: 'DeepSeek Chat',
    contextWindow: 131_072,
    maxOutputTokens: 8_192,
    inputTypes: ['text'],
    reasoningEnabled: false,
    reasoningLevels: [],
  },
  {
    id: 'deepseek-reasoner',
    displayName: 'DeepSeek Reasoner',
    contextWindow: 131_072,
    maxOutputTokens: 65_536,
    inputTypes: ['text'],
    reasoningEnabled: false,
    // 默认低/中/高；DeepSeek 映射 medium/high → high
    reasoningLevels: [
      { tier: 'low', apiValue: 'low' },
      { tier: 'medium', apiValue: 'high' },
      { tier: 'high', apiValue: 'high' },
    ],
  },
];

/** 首版仅 DeepSeek；后续加供应商只扩此表 */
export const PROVIDER_CATALOG: ProviderCatalogItem[] = [
  {
    id: 'deepseek',
    label: 'DeepSeek API',
    baseUrl: 'https://api.deepseek.com',
    supportsListModels: true,
    defaultModels: DEEPSEEK_DEFAULT_MODELS,
  },
];

export function getProviderCatalogItem(id: string): ProviderCatalogItem | undefined {
  return PROVIDER_CATALOG.find((item) => item.id === id);
}
