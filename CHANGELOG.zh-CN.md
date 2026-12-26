---
changelogVersion: 1
plugin: "bddiudiu_minimax-tts"
version: "1.0.0"
locale: zh-CN
---
# Changelog

## [1.0.0]

### Added

- 支持 MiniMax Speech 2.8、2.6、02、01 四个系列的 8 款 HD 和 Turbo 语音合成模型。
- 通过 `POST /v1/t2a_v2` 同步获取音频地址，或通过 `POST /v1/t2a_async_v2` 提交长文本，再用网关任务 ID 获取结果。
- 通过 `POST /v1/tasks/bddiudiu_minimax-tts` 提交同步或异步任务，并通过网关下载已完成的文件。
- 任务按加权字符数预扣，完成后使用 MiniMax 返回的有效用量结算。同步任务还会上报上游返回的首次计费音色数。
- 通过 `POST /v1/audio/speech` 获取二进制音频或 SSE 流，使用普通音频转发定价。
