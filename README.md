---
locale: en
translations:
  zh-CN: README.zh-CN.md
---
# MiniMax TTS

Use MiniMax T2A for short speech, long-form narration, or OpenAI-compatible audio. Choose a **task endpoint** for character-based settlement. Choose **Speech** for audio bytes or server-sent events (SSE).

## Channel setup

1. On New API, install and enable `bddiudiu_minimax-tts`. Use a host that supports both task and provider plugins, such as `v1.0.0-rc.53`.
2. Create a **Task Plugin** channel (type 61), bind **MiniMax TTS**, and paste the MiniMax API key without a `Bearer` prefix. Clients send their own New API token to the gateway.
3. Leave Base URL empty for mainland China (`https://api.minimax.cn`). For an international key, use `https://api.minimax.io`. Enter the origin without `/v1`.
4. Select the user groups and models your MiniMax account can access. Enable the Speech relay route if required. For an alias, add it to the channel and map it to a model below.
5. Configure task prices and ordinary Speech prices separately. For signed downloads, set `TaskPublicAddress` or its fallback `ServerAddress` to a gateway URL clients can reach. Keep background task polling enabled for asynchronous jobs.

## Preventing duplicate submissions

**For `POST /v1/audio/speech`**, merge this entry into the channel's request header override. Apply it on every channel serving the model, including failover routes.

```json
{"X-Stainless-Retry-Count":"{client_header:X-Stainless-Retry-Count}"}
```

The first request must carry `X-Stainless-Retry-Count: 0`. The [OpenAI Go SDK](https://github.com/openai/openai-go/blob/v1.12.0/README.md#retries) sends a counter automatically. For a one-off curl call, send zero and leave retries off. Never hard-code zero in the channel. Missing or invalid counters and positive retry counts stop Speech before it contacts the provider. New API rc.53 may return HTTP 500 for a blocked attempt.

Speech returns inline audio without an intermediate file download. It has no persistent gateway task ID. A lost response can still leave one completed, billable synthesis. Check the first request in the usage log before starting another.

**For recoverable downloads**, submit a task once and save its public `task_id`. Retry the artifact GET with that ID while the source is valid. Task submissions accept clients without a counter and reject nonzero counts when supplied. Disable automatic POST retries for such clients and for any proxy that replays requests. Avoid gateway resubmission or failover after an ambiguous upstream timeout. A fresh POST, a reset counter or a transparent replay can create another billable job. The plugin has no shared idempotency store. If the provider returns an unknown status, the reservation may remain until a later poll or the gateway timeout.

## Models

| Family | HD | Turbo |
| --- | --- | --- |
| Speech 2.8 | `speech-2.8-hd` | `speech-2.8-turbo` |
| Speech 2.6 | `speech-2.6-hd` | `speech-2.6-turbo` |
| Speech 02 | `speech-02-hd` | `speech-02-turbo` |
| Speech 01 | `speech-01-hd` | `speech-01-turbo` |

## Gateway endpoints

| Request | Result |
| --- | --- |
| `POST /v1/t2a_v2` | Synchronous MiniMax JSON with an HTTPS audio URL in `data.audio` |
| `POST /v1/t2a_async_v2` | Long-text job with a public `task_id` |
| `GET /v1/query/t2a_async_query_v2?task_id={task_id}` | `Processing`, `Success`, `Failed`, or `Expired` |
| `GET /v1/files/retrieve?file_id={task_id}` | Signed gateway link in `file.download_url` after success |
| `POST /v1/tasks/bddiudiu_minimax-tts` | Gateway task receipt. Set `mode` to `sync` (default) or `async` |
| `GET /v1/tasks/{task_id}` | Gateway task status and progress |
| `GET /v1/tasks/{task_id}/artifacts` | Available artifacts and their download links |
| `GET /v1/tasks/{task_id}/artifacts/audio/content` | Download the completed file through New API |
| `POST /v1/audio/speech` | Binary audio by default, or SSE with `stream_format: "sse"` |

The first four paths also work under `/bddiudiu_minimax-tts/v1/...`. Use this prefix to select the plugin on a shared native route. Check `base_resp.status_code` even on HTTP 200. Zero means the native request succeeded. Use the public task ID as `file_id` when retrieving a file.

Generic submission can initially return `queued` even for synchronous synthesis. Read the task status and download only after `SUCCESS`. A task status response contains metadata. Use the artifact endpoint for the file.

## Billing

For each model, set the task price under this plugin's provider override, for example `bddiudiu_minimax-tts::speech-2.8-turbo`. Native and generic tasks share these fields.

| Usage field | Price to enter | Quantity |
| --- | --- | --- |
| `characters` | USD per 1,000,000 billable characters | Each Han code point counts twice. Each other code point, including punctuation and spaces, counts once. For example, `Hi你好!` counts as 7. |
| `custom_voices` | USD per newly billed custom voice | A synchronous task reports MiniMax's `extra_info.usage_voice_count` for first use of cloned or designed voices. Set the price to zero to waive this charge. |

The gateway uses its `token` unit for the million-character price scale. The plugin sends whole character counts. Multiply a price per 10,000 characters by 100 before entering it in the editor.

The gateway reserves the input estimate and zero custom voices. Synchronous completion uses `extra_info.usage_characters`. Asynchronous completion uses `usage_characters` saved from job creation. A valid zero overrides the estimate. Missing or invalid measurements leave the corresponding reservation unchanged. The asynchronous API does not report first-use voice counts, so this plugin adds no voice charge for asynchronous jobs.

**Speech** uses ordinary model billing, separate from the task override. For consistent binary and SSE charges on rc.53, choose tiered expression pricing on the public model (and any aliases). Use a fixed request price such as `tier("request", fixed(P))` after replacing `P` with your numeric USD price per request. Verify both modes against a test token. Binary audio has no task usage fields. An SSE completion can report the provider's valid character count in `input_tokens`. Use a task for character-based billing. Speech adds no first-use voice charge.

## Examples

Replace the gateway origin and the placeholder token. Send a synchronous native request to receive an audio URL.

```bash
curl https://gateway.example.com/v1/t2a_v2 \
  -H 'Authorization: Bearer sk-...' \
  -H 'Content-Type: application/json' \
  -d '{"model":"speech-2.8-hd","text":"Welcome to the show.","voice_setting":{"voice_id":"English_Graceful_Lady","speed":1}}'
```

For a long script, send the same native body to `/v1/t2a_async_v2`, or use the generic task endpoint with the shorthand below.

```bash
curl https://gateway.example.com/v1/tasks/bddiudiu_minimax-tts \
  -H 'Authorization: Bearer sk-...' \
  -H 'Content-Type: application/json' \
  -d '{"model":"speech-2.8-turbo","mode":"async","input":"Chapter one. The garden was still.","voice":"audiobook_male_1"}'
```

Save a binary Speech response directly.

```bash
curl --fail-with-body https://gateway.example.com/v1/audio/speech \
  -H 'X-Stainless-Retry-Count: 0' \
  -H 'Authorization: Bearer sk-...' \
  -H 'Content-Type: application/json' \
  -d '{"model":"speech-2.8-turbo","input":"Hello world!","voice":"nova","response_format":"mp3"}' \
  --output speech.mp3
```

## Voices and limits

- Use a MiniMax voice ID. The `voice` shorthand also maps `alloy`, `echo`, `fable`, `onyx`, `nova`, `shimmer`, `ash`, `coral`, and `sage` to MiniMax presets. For example, `nova` selects `female-shaonv`. Use `voice_setting.voice_id` for a literal ID on native routes.
- Synchronous requests accept 1 to 9,999 Unicode code points. Asynchronous requests accept up to 100,000 weighted characters. Send text directly. File input, callbacks, and client-supplied usage are rejected.
- Task synthesis uses non-streaming URL output for synchronous requests. Speech accepts `mp3`, `wav`, `flac`, `pcm`, or `opus`. Speech PCM uses 24 kHz mono audio. Speed ranges from 0.5 to 2. Only Speech supports SSE.
- The `whisper` emotion requires Speech 2.6. Speech 01 and 02 do not support `fluent` or the `Persian`, `Filipino`, and `Tamil` language boosts.
- Retrieve results promptly. MiniMax documents 24 hours for synchronous URLs and 9 hours for asynchronous download links. Keep signed links private. A gateway link cannot restore an expired MiniMax file.

See MiniMax's [synchronous synthesis](https://platform.minimax.cn/docs/api-reference/speech-t2a-http), [asynchronous synthesis](https://platform.minimax.cn/docs/api-reference/speech-t2a-async-create), [status](https://platform.minimax.cn/docs/api-reference/speech-t2a-async-query), and [file download](https://platform.minimax.cn/docs/api-reference/file-management-retrieve-content) references.
