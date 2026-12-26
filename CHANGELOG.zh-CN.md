---
changelogVersion: 1
plugin: "bddiudiu_minimax-tts"
version: "1.0.1"
locale: zh-CN
---
# Changelog

## [1.0.1]

### Changed

- Speech 在输出开始前遇到结果不确定的上游错误或无效音频时，返回 HTTP 424。

### Fixed

- 拦截客户端携带非零重试计数的重复提交，保留原任务查询和下载能力。

### Migration

- 按使用说明配置渠道请求头覆盖，转发客户端的 `X-Stainless-Retry-Count`。Speech 首次请求必须携带值为 0 的计数。
- 客户端无法提供计数或需要重试下载时，请使用任务接口。
