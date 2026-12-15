use std::time::Duration;

use reqwest::Client;

/// 构建共享 reqwest 客户端：rustls 免 OpenSSL 依赖，统一超时与 UA
pub fn build_http_client() -> Result<Client, reqwest::Error> {
    Client::builder()
        .timeout(Duration::from_secs(15))
        .user_agent("zero-one-skeleton/0.1")
        .build()
}
