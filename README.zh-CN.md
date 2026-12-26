---
locale: zh-CN
---
# MiniMax 语音合成

通过 MiniMax T2A 合成短句和长篇旁白，也可以接入兼容 OpenAI Speech 的客户端。需要按字符结算时使用**任务接口**，需要直接获取音频字节或 SSE 流时使用 **Speech 接口**。

## 渠道设置

1. 在 New API 中安装并启用 `bddiudiu_minimax-tts`。网关需要同时支持任务插件和提供商转发，例如 `v1.0.0-rc.53`。
2. 新建**任务插件（类型 61）**渠道，绑定 **MiniMax 语音合成**，密钥栏填写 MiniMax API Key，无需添加 `Bearer` 前缀。客户端使用自己的 New API 令牌访问网关。
3. 国内站的 Base URL 留空即可，默认使用 `https://api.minimax.cn`。国际站密钥请填写 `https://api.minimax.io`。地址末尾无需添加 `/v1`。
4. 选择用户分组和账号已开通的模型。需要 Speech 时启用对应转发路由。使用别名时，将别名加入渠道模型列表，再映射到下表中的实际模型。
5. 分别配置任务价格和普通 Speech 价格。使用签名下载链接时，将 `TaskPublicAddress` 或其回退项 `ServerAddress` 设为客户端可访问的网关地址。异步合成需要开启后台任务轮询。

## 普通客户端与自动重试

**普通客户端可直接调用 `POST /v1/audio/speech`，无需特殊请求头。** 网关从合成响应中直接读取音频，避开了结算后再下载文件的失败环节。若网关到客户端之间的响应丢失，已经完成的首次合成仍可能计费。

**可选的重试保护。** 如果客户端不发送重试计数，请关闭合成 POST 的自动重试。如果 SDK 会在重试时递增 `X-Stainless-Retry-Count`，可在承接该模型的各个 Speech 渠道中保留或添加以下请求头覆盖规则，包括故障切换渠道。[OpenAI Go SDK](https://github.com/openai/openai-go/blob/v1.12.0/README.md#retries) 首次发送 0，重试时自动递增。

```json
{"X-Stainless-Retry-Count":"{client_header:X-Stainless-Retry-Count}"}
```

未转发时，Speech 插件看不到客户端计数。启用转发后，未携带计数和计数为 0 的请求均可通过。如果转发的计数不是 `0`，插件会在联系厂商前拦截请求。官方 rc.53 可能对被拦截的请求返回 HTTP 500。切勿在渠道里将计数固定为 0，也不要对所有重试重复发送 0。

**需要重新下载时，请使用任务接口。** 只提交一次，保存公开的 `task_id`。在源文件有效期内，下载失败只重试该任务的产物 GET。任务钩子可直接读取客户端的重试计数，无需配置转发。若 POST 未收到回执，先查网关记录，确认是否已受理。任务状态未知时，预扣可能保留至后续轮询确认结果或网关判定超时。

Speech 不生成可恢复的网关任务 ID。拦截重复提交也无法找回首次交付时丢失的音频。无标记重发、重置计数和代理重放仍会产生新请求。仅设置 `Idempotency-Key` 也无法让该版本的网关自动去重。用户可能有意多次合成相同文本，插件不会仅凭文本相同拒绝合成。

## 支持模型

| 系列 | HD | Turbo |
| --- | --- | --- |
| Speech 2.8 | `speech-2.8-hd` | `speech-2.8-turbo` |
| Speech 2.6 | `speech-2.6-hd` | `speech-2.6-turbo` |
| Speech 02 | `speech-02-hd` | `speech-02-turbo` |
| Speech 01 | `speech-01-hd` | `speech-01-turbo` |

## 网关接口

| 请求 | 返回结果 |
| --- | --- |
| `POST /v1/t2a_v2` | 同步合成，JSON 中的 `data.audio` 是 HTTPS 音频地址 |
| `POST /v1/t2a_async_v2` | 提交长文本，返回网关公开的 `task_id` |
| `GET /v1/query/t2a_async_query_v2?task_id={task_id}` | 返回 `Processing`、`Success`、`Failed` 或 `Expired` |
| `GET /v1/files/retrieve?file_id={task_id}` | 成功后从 `file.download_url` 取得网关签名下载链接 |
| `POST /v1/tasks/bddiudiu_minimax-tts` | 返回网关任务回执。`mode` 可选 `sync`（默认）或 `async` |
| `GET /v1/tasks/{task_id}` | 查询网关任务状态和进度 |
| `GET /v1/tasks/{task_id}/artifacts` | 列出可用产物及下载链接 |
| `GET /v1/tasks/{task_id}/artifacts/audio/content` | 通过 New API 下载已完成的文件 |
| `POST /v1/audio/speech` | 默认返回二进制音频，设置 `stream_format: "sse"` 可获取 SSE 流 |

前四个原生接口也支持 `/bddiudiu_minimax-tts/v1/...` 前缀。多个插件共用路径时，可用此前缀指定本插件。即使 HTTP 状态码为 200，也要检查 `base_resp.status_code`，值为 0 表示原生请求成功。检索文件时用网关任务 ID 填写 `file_id`。

通过通用入口提交同步合成时，回执中也可能显示 `queued`。查询任务，待状态变为 `SUCCESS` 后再下载。任务查询只返回状态等信息，文件从产物接口获取。

## 计费

原生任务和通用任务使用相同的用量字段。请在模型定价中为每个模型单独配置本插件的覆盖价格，例如 `bddiudiu_minimax-tts::speech-2.8-turbo`。

| 用量字段 | 管理员填写的单价 | 数量计算 |
| --- | --- | --- |
| `characters` | 美元／百万计费字符 | 每个汉字计 2，其余 Unicode 码点各计 1，包含标点和空格。例如 `Hi你好!` 计 7。 |
| `custom_voices` | 美元／首次计费音色 | 同步任务按 MiniMax 返回的 `extra_info.usage_voice_count` 上报首次计费的复刻或文生音色数量。无需单独收费时将单价设为 0。 |

网关使用 `token` 单位显示百万字符价格，插件上报整数计费字符数。若已有每万字符的美元单价，录入时需乘以 100。

提交时按输入文本预估字符数，首次计费音色数预留为 0。同步任务按 `extra_info.usage_characters` 结算，异步任务完成后采用创建时保存的 `usage_characters`。上游明确返回 0 时按 0 结算，字段缺失或异常时保留该项预估。异步接口未提供首次计费音色数，本插件不对异步任务追加音色费用。

**Speech 接口**使用普通模型定价。为使二进制和 SSE 在 rc.53 上按相同规则扣费，请给对外模型及别名选择阶梯表达式定价。可以使用 `tier("request", fixed(P))`，保存前将 `P` 换成每次请求的美元单价数值。请用测试令牌分别核对两种模式。二进制音频没有任务用量字段。SSE 结束事件可将厂商返回的有效字符数写入 `input_tokens`。需要按字符结算时，请使用任务接口。 该入口不另收首次音色费用。

## 调用示例

将示例中的网关地址和令牌换成实际值。原生同步请求可直接获取音频地址。

```bash
curl https://gateway.example.com/v1/t2a_v2 \
  -H 'Authorization: Bearer sk-...' \
  -H 'Content-Type: application/json' \
  -d '{"model":"speech-2.8-hd","text":"欢迎收听今天的节目。","voice_setting":{"voice_id":"female-shaonv","speed":1}}'
```

合成长文本时，可以把同样的原生请求体发到 `/v1/t2a_async_v2`，也可以使用下面的通用任务入口。

```bash
curl https://gateway.example.com/v1/tasks/bddiudiu_minimax-tts \
  -H 'Authorization: Bearer sk-...' \
  -H 'Content-Type: application/json' \
  -d '{"model":"speech-2.8-turbo","mode":"async","input":"第一章。花园里一片寂静。","voice":"audiobook_male_1"}'
```

使用 Speech 接口直接保存二进制音频。

```bash
curl --fail-with-body https://gateway.example.com/v1/audio/speech \
  -H 'Authorization: Bearer sk-...' \
  -H 'Content-Type: application/json' \
  -d '{"model":"speech-2.8-turbo","input":"你好，世界！","voice":"nova","response_format":"mp3"}' \
  --output speech.mp3
```

## 音色和限制

- 可以直接使用 MiniMax 音色 ID。`voice` 简写还支持将 `alloy`、`echo`、`fable`、`onyx`、`nova`、`shimmer`、`ash`、`coral`、`sage` 映射到 MiniMax 预设音色，例如 `nova` 对应 `female-shaonv`。原生接口需要原样传递音色 ID 时使用 `voice_setting.voice_id`。
- 同步合成接受 1 至 9,999 个 Unicode 码点，异步合成最多接受 100,000 个加权计费字符。请直接提交文本。插件拒绝文件输入、回调地址和客户端提供的用量。
- 同步任务固定采用非流式 URL 输出。Speech 接口支持 `mp3`、`wav`、`flac`、`pcm` 和 `opus`。Speech 的 PCM 输出采用 24 kHz 单声道。语速范围为 0.5 至 2。只有 Speech 接口支持 SSE。
- `whisper` 情绪仅适用于 Speech 2.6。Speech 01 和 02 不支持 `fluent`，也不支持 `Persian`、`Filipino`、`Tamil` 三种语言增强。
- 请及时下载结果。MiniMax 标注的同步音频地址有效期为 24 小时，异步下载链接为 9 小时。请妥善保管签名链接。上游文件过期后，网关链接也无法恢复该文件。

可查阅 MiniMax 的[同步合成](https://platform.minimax.cn/docs/api-reference/speech-t2a-http)、[异步合成](https://platform.minimax.cn/docs/api-reference/speech-t2a-async-create)、[任务查询](https://platform.minimax.cn/docs/api-reference/speech-t2a-async-query)和[文件下载](https://platform.minimax.cn/docs/api-reference/file-management-retrieve-content)文档。
