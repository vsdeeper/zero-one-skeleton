import { getProviderCatalogItem } from '@/constants/provider-catalog';
import type { ListedProviderModel } from '@/types/provider';
import {
  DEFAULT_REASONING_LEVELS,
  DEEPSEEK_DEFAULT_REASONING_LEVELS,
  DEEPSEEK_REASONING_API_VALUES,
  DEEPSEEK_REASONING_LEVELS,
  FALLBACK_CONTEXT_WINDOW,
  FALLBACK_MAX_OUTPUT_TOKENS,
  REASONING_TIERS,
} from './constants';
import type { ModelInputType, ProviderModel, ReasoningLevelMapping, ReasoningTier } from './types';

/** 按供应商解析档位对应的 API 参数值 */
export function resolveReasoningApiValue(tier: ReasoningTier, providerId?: string): string {
  if (providerId === 'deepseek') return DEEPSEEK_REASONING_API_VALUES[tier];
  return tier;
}

/** 开启推理时的默认档位副本（低 / 中 / 高），避免多行共享同一数组引用 */
export function createDefaultReasoningLevels(providerId?: string): ReasoningLevelMapping[] {
  const source =
    providerId === 'deepseek' ? DEEPSEEK_DEFAULT_REASONING_LEVELS : DEFAULT_REASONING_LEVELS;
  return source.map((item) => ({ ...item }));
}

function isReasoningTier(value: string): value is ReasoningTier {
  return (REASONING_TIERS as string[]).includes(value);
}

/**
 * 将供应商 effort 档位映射为应用内 reasoningLevels。
 * DeepSeek：按映射表展开应用档位，并只保留 apiValue 落在接口支持集内的项（另附 off）。
 */
export function mapEffortLevelsToReasoning(
  levels: string[] | null | undefined,
  providerId?: string,
): ReasoningLevelMapping[] {
  if (!levels?.length) return [];

  if (providerId === 'deepseek') {
    const supported = new Set(
      levels.map((item) => item.trim().toLowerCase()).filter((item) => item.length > 0),
    );
    return DEEPSEEK_REASONING_LEVELS.filter(
      (item) => item.tier === 'off' || supported.has(item.apiValue),
    ).map((item) => ({ ...item }));
  }

  const mappings: ReasoningLevelMapping[] = [];
  const seen = new Set<ReasoningTier>();

  for (const level of levels) {
    const normalized = level.trim().toLowerCase();
    if (!isReasoningTier(normalized) || seen.has(normalized)) continue;
    seen.add(normalized);
    mappings.push({
      tier: normalized,
      apiValue: resolveReasoningApiValue(normalized, providerId),
    });
  }

  // 任务级 off：接口通常不含，末尾补一条
  if (!seen.has('off')) {
    mappings.push({ tier: 'off', apiValue: resolveReasoningApiValue('off', providerId) });
  }
  return mappings;
}

function mapInputModalities(modalities: string[] | null | undefined): ModelInputType[] {
  if (!modalities?.length) return ['text'];
  const result: ModelInputType[] = [];
  for (const item of modalities) {
    if ((item === 'text' || item === 'image') && !result.includes(item)) {
      result.push(item);
    }
  }
  return result.length > 0 ? result : ['text'];
}

/** 新勾选模型预填：接口字段 → 目录默认 → 最小回落；reasoningEnabled 恒为 false */
export function buildProviderModelFromListed(
  listed: ListedProviderModel,
  providerId: string,
): ProviderModel {
  const catalogModel = getProviderCatalogItem(providerId)?.defaultModels.find(
    (model) => model.id === listed.id,
  );

  const reasoningLevels =
    listed.effortSupportedLevels && listed.effortSupportedLevels.length > 0
      ? mapEffortLevelsToReasoning(listed.effortSupportedLevels, providerId)
      : (catalogModel?.reasoningLevels ?? []);

  return {
    id: listed.id,
    displayName: listed.name?.trim() || catalogModel?.displayName || listed.id,
    contextWindow: listed.contextWindow ?? catalogModel?.contextWindow ?? FALLBACK_CONTEXT_WINDOW,
    maxOutputTokens:
      listed.maxOutputTokens ?? catalogModel?.maxOutputTokens ?? FALLBACK_MAX_OUTPUT_TOKENS,
    inputTypes: listed.inputModalities
      ? mapInputModalities(listed.inputModalities)
      : (catalogModel?.inputTypes ?? ['text']),
    reasoningEnabled: false,
    reasoningLevels,
  };
}

/** 手动添加的空模型行：不预填 id / 名称 / token 上限 */
export function createBlankProviderModel(): ProviderModel {
  return {
    id: '',
    displayName: '',
    contextWindow: null,
    maxOutputTokens: null,
    inputTypes: ['text'],
    reasoningEnabled: false,
    reasoningLevels: [],
  };
}

function isOptionalNumber(value: unknown): value is number | null {
  return value === null || typeof value === 'number';
}

export function isProviderModel(value: unknown): value is ProviderModel {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.displayName === 'string' &&
    isOptionalNumber(candidate.contextWindow) &&
    isOptionalNumber(candidate.maxOutputTokens) &&
    Array.isArray(candidate.inputTypes) &&
    typeof candidate.reasoningEnabled === 'boolean' &&
    Array.isArray(candidate.reasoningLevels)
  );
}

export function isProviderEntry(value: unknown): value is { id: string; models: unknown } {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.id === 'string' && 'models' in candidate;
}
