//! 模型供应商：列可用模型（密钥由凭据库读取后由本层代发）。

use reqwest::Client;
use serde::Deserialize;

use crate::dto::providers::{ListProviderModelsResultDto, ListedProviderModelDto};
use crate::error::{AppError, AppResult};
use crate::services::secrets;

const DEEPSEEK_DEFAULT_BASE_URL: &str = "https://api.deepseek.com";

#[derive(Debug, Deserialize)]
struct UpstreamModelsResponse {
    data: Vec<UpstreamModel>,
}

#[derive(Debug, Deserialize)]
struct UpstreamModel {
    id: String,
    #[serde(default)]
    name: Option<String>,
    #[serde(default)]
    context_window: Option<u64>,
    #[serde(default)]
    max_output_tokens: Option<u64>,
    #[serde(default)]
    input_modalities: Option<Vec<String>>,
    #[serde(default)]
    effort: Option<UpstreamEffort>,
}

#[derive(Debug, Deserialize)]
struct UpstreamEffort {
    supported_levels: Vec<String>,
    #[serde(default)]
    default_level: Option<String>,
}

fn resolve_base_url(provider_id: &str, override_url: Option<&str>) -> AppResult<String> {
    if let Some(url) = override_url.map(str::trim).filter(|s| !s.is_empty()) {
        return Ok(url.trim_end_matches('/').to_string());
    }
    match provider_id {
        "deepseek" => Ok(DEEPSEEK_DEFAULT_BASE_URL.to_string()),
        _ => Err(AppError::InvalidArgument(format!(
            "暂不支持列出供应商「{provider_id}」的模型"
        ))),
    }
}

/// 请求供应商 `/models`：优先用临时 api_key，否则读凭据库
pub async fn list_provider_models(
    http: &Client,
    provider_id: &str,
    base_url: Option<&str>,
    api_key: Option<&str>,
) -> AppResult<ListProviderModelsResultDto> {
    let id = provider_id.trim();
    if id.is_empty() {
        return Err(AppError::InvalidArgument("供应商 id 不能为空".into()));
    }
    if id != "deepseek" {
        return Err(AppError::InvalidArgument(format!(
            "暂不支持列出供应商「{id}」的模型"
        )));
    }

    let secret = match api_key.map(str::trim).filter(|s| !s.is_empty()) {
        Some(key) => key.to_string(),
        None => secrets::get_provider_secret(id)?,
    };
    let base = resolve_base_url(id, base_url)?;
    let url = format!("{base}/models");

    let response = http
        .get(&url)
        .bearer_auth(&secret)
        .send()
        .await
        .map_err(AppError::from)?;

    let status = response.status();
    let body = response.text().await.map_err(AppError::from)?;
    if !status.is_success() {
        return Err(AppError::Config(format!("列模型失败 ({status}): {body}")));
    }

    let parsed: UpstreamModelsResponse = serde_json::from_str(&body)
        .map_err(|err| AppError::Config(format!("解析模型列表失败: {err}")))?;

    let models = parsed
        .data
        .into_iter()
        .map(|item| ListedProviderModelDto {
            id: item.id,
            name: item.name,
            context_window: item.context_window,
            max_output_tokens: item.max_output_tokens,
            input_modalities: item.input_modalities,
            effort_supported_levels: item.effort.as_ref().map(|e| e.supported_levels.clone()),
            effort_default_level: item.effort.and_then(|e| e.default_level),
        })
        .collect();

    Ok(ListProviderModelsResultDto { models })
}
