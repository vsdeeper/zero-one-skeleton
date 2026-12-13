import { Button, Card, Flex, Form, Input, Popconfirm, Select, Typography } from 'antd';
import ModelListEditor from './components/ModelListEditor';
import SelectModelsModal from './components/SelectModelsModal';
import { useProviderEditPane } from './hooks/useProviderEditPane';
import styles from './ProviderEditPane.module.css';

type ProviderEditPaneProps = {
  /** null = 添加模式 */
  editingId: string | null;
  onClose: () => void;
};

/** 供应商内联编辑：密钥进凭据库，模型元数据进 settings */
export default function ProviderEditPane({ editingId, onClose }: ProviderEditPaneProps) {
  const {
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
  } = useProviderEditPane({ editingId, onClose });

  return (
    <>
      <Card className={styles.card}>
        {editingId ? (
          <div className={styles.delete}>
            <Popconfirm
              title="确定删除这个供应商？将同时删除已保存的 API 密钥。"
              okText="删除"
              cancelText="取消"
              okButtonProps={{ danger: true }}
              onConfirm={() => void handleDelete()}
            >
              <Button type="link" size="small" danger disabled={saving}>
                删除
              </Button>
            </Popconfirm>
          </div>
        ) : null}

        <Form
          form={form}
          layout="vertical"
          className={styles.form}
          onValuesChange={(changed) => {
            if ('models' in changed) setCustomized(true);
          }}
          onFinish={(values) => void handleSave(values)}
        >
          <Form.Item
            label="提供商"
            name="providerId"
            rules={[{ required: true, message: '请选择供应商' }]}
          >
            <Select
              placeholder="请选择"
              options={availableProviders}
              disabled={Boolean(editingId)}
              allowClear={!editingId}
            />
          </Form.Item>
          <Form.Item
            label="API 密钥"
            name="apiKey"
            tooltip="密钥由系统安全保存。已保存时可留空，不修改现有密钥。"
          >
            <Input.Password
              placeholder={hasSecret ? '已保存，留空则不修改' : '请输入'}
              autoComplete="off"
            />
          </Form.Item>

          <Flex align="center" justify="space-between" className={styles.modelsHeader}>
            <Flex align="center" gap={8}>
              <Typography.Text strong>模型</Typography.Text>
              {customized ? (
                <>
                  <Typography.Text type="secondary">已自定义</Typography.Text>
                  <Button type="link" size="small" onClick={restoreDefaults}>
                    恢复默认
                  </Button>
                </>
              ) : (
                <Typography.Text type="secondary">使用内置目录默认</Typography.Text>
              )}
            </Flex>
            {catalog?.supportsListModels ? (
              <Button loading={fetching} size="small" onClick={() => void fetchModels()}>
                获取可用模型
              </Button>
            ) : null}
          </Flex>

          {!customized ? (
            <div className={styles.catalogHint}>
              正在使用内置目录的全部模型；挑选或添加模型后，只提供列表中的模型
            </div>
          ) : null}

          <ModelListEditor providerId={providerId} />

          <Flex justify="flex-end" gap={8} className={styles.actions}>
            <Button onClick={onClose} disabled={saving}>
              取消
            </Button>
            <Button type="primary" htmlType="submit" loading={saving}>
              保存
            </Button>
          </Flex>
        </Form>
      </Card>

      <SelectModelsModal
        open={selectOpen}
        models={listedModels}
        initialSelectedIds={customized ? models.map((item) => item.id) : []}
        onCancel={() => setSelectOpen(false)}
        onConfirm={applySelectedModels}
      />
    </>
  );
}
