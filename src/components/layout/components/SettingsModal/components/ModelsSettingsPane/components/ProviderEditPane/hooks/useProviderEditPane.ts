import { App, Form } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { buildProviderModelFromListed, useProvidersSettings } from '@/components/model-providers';
import { getProviderCatalogItem, PROVIDER_CATALOG } from '@/constants/provider-catalog';
import {
  deleteProviderSecret,
  hasProviderSecret,
  listProviderModels,
  setProviderSecret,
  toErrorMessage,
} from '@/lib/api';
import type { ListedProviderModel, ProviderEntry, ProviderModel } from '@/types/provider';

export type ProviderEditFormValues = {
  providerId: string;
  apiKey?: string;
  models: ProviderModel[];
};

type UseProviderEditPaneParams = {
  editingId: string | null;
  onClose: () => void;
};

/** 供应商编辑表单：读盘、密钥、拉模型与保存/删除 */
export function useProviderEditPane({ editingId, onClose }: UseProviderEditPaneParams) {
  const { message } = App.useApp();
  const { settings, upsertEntry, removeEntry } = useProvidersSettings();
  const [form] = Form.useForm<ProviderEditFormValues>();
  const [saving, setSaving] = useState(false);
  const [hasSecret, setHasSecret] = useState(false);
  const [customized, setCustomized] = useState(false);
  const [listedModels, setListedModels] = useState<ListedProviderModel[]>([]);
  const [selectOpen, setSelectOpen] = useState(false);
  const [fetching, setFetching] = useState(false);

  const existingIds = useMemo(
    () => new Set(settings.items.map((item) => item.id)),
    [settings.items],
  );

  const availableProviders = useMemo(
    () =>
      PROVIDER_CATALOG.filter((item) => item.id === editingId || !existingIds.has(item.id)).map(
        (item) => ({ value: item.id, label: item.label }),
      ),
    [editingId, existingIds],
  );

  const providerId = Form.useWatch('providerId', form) ?? editingId ?? '';
  const watchedModels = Form.useWatch('models', form);
  const models = (watchedModels ?? []).filter((item): item is ProviderModel =>
    Boolean(item && typeof item.id === 'string'),
  );
  const catalog = getProviderCatalogItem(providerId);
  const defaultProviderId = availableProviders[0]?.value ?? '';

  useEffect(() => {
    const entry = editingId ? settings.items.find((item) => item.id === editingId) : undefined;
    const id = entry?.id ?? defaultProviderId;
    const catalogItem = getProviderCatalogItem(id);
    const nextModels = entry?.models
      ? entry.models
      : catalogItem
        ? [...catalogItem.defaultModels]
        : [];

    form.setFieldsValue({ providerId: id, apiKey: undefined, models: nextModels });
    setCustomized(Boolean(entry?.models));

    if (entry?.id) {
      void hasProviderSecret(entry.id)
        .then(setHasSecret)
        .catch(() => setHasSecret(false));
    } else {
      setHasSecret(false);
    }
  }, [editingId, settings.items, defaultProviderId, form]);

  const restoreDefaults = () => {
    const defaults = catalog ? [...catalog.defaultModels] : [];
    setCustomized(false);
    form.setFieldsValue({ models: defaults });
  };

  const fetchModels = async () => {
    if (!providerId) {
      message.warning('请先选择供应商');
      return;
    }
    const draftKey = form.getFieldValue('apiKey')?.trim() || null;
    if (!draftKey && !hasSecret) {
      message.warning('请先填写 API 密钥');
      return;
    }
    setFetching(true);
    try {
      const listed = await listProviderModels({
        providerId,
        baseUrl: catalog?.baseUrl ?? null,
        apiKey: draftKey,
      });
      setListedModels(listed);
      setSelectOpen(true);
    } catch (error) {
      message.error(toErrorMessage(error));
    } finally {
      setFetching(false);
    }
  };

  const applySelectedModels = (selectedIds: string[]) => {
    const listedById = new Map(listedModels.map((item) => [item.id, item]));
    const existingById = new Map(models.map((item) => [item.id, item]));
    const next: ProviderModel[] = [];
    for (const id of selectedIds) {
      const existing = existingById.get(id);
      if (existing) {
        next.push(existing);
        continue;
      }
      const listed = listedById.get(id);
      next.push(
        listed
          ? buildProviderModelFromListed(listed, providerId)
          : buildProviderModelFromListed({ id }, providerId),
      );
    }
    setCustomized(true);
    form.setFieldsValue({ models: next });
    setSelectOpen(false);
  };

  const handleSave = async (values: ProviderEditFormValues) => {
    setSaving(true);
    try {
      const id = values.providerId;
      const key = values.apiKey?.trim();
      if (key) {
        await setProviderSecret(id, key);
      }

      const entry: ProviderEntry = {
        id,
        models: customized
          ? values.models.filter((item): item is ProviderModel =>
              Boolean(item && typeof item.id === 'string'),
            )
          : null,
      };
      await upsertEntry(entry);
      message.success('已保存');
      onClose();
    } catch (error) {
      message.error(toErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      await removeEntry(editingId);
      await deleteProviderSecret(editingId);
      message.success('已删除');
      onClose();
    } catch (error) {
      message.error(toErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return {
    form,
    saving,
    hasSecret,
    customized,
    setCustomized,
    listedModels,
    selectOpen,
    setSelectOpen,
    fetching,
    availableProviders,
    providerId,
    models,
    catalog,
    restoreDefaults,
    fetchModels,
    applySelectedModels,
    handleSave,
    handleDelete,
  };
}
