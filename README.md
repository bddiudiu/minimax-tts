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

## Speech clients and retries

**Ordinary clients can call `POST /v1/audio/speech` without a special header.** The gateway reads audio from the synthesis response itself. There is no separate download that could fail after settlement. A completed synthesis can still be billed if the response is lost between the gateway and the client.

**Optional retry protection.** If the client does not send a retry counter, disable automatic retries of synthesis POSTs. For SDKs that increment `X-Stainless-Retry-Count`, keep or add the following override on every Speech channel serving the model, including failover channels. The [OpenAI Go SDK](https://github.com/openai/openai-go/blob/v1.12.0/README.md#retries) sends a zero counter on the first attempt and increments it on retries.

```json
{"X-Stainless-Retry-Count":"{client_header:X-Stainless-Retry-Count}"}
```

Without forwarding, the Speech converter cannot see the client's counter. With forwarding, a missing counter or zero is accepted. The plugin blocks any forwarded value other than `0` before contacting the provider. New API rc.53 can return HTTP 500 on a blocked attempt. Never hard-code zero on the channel or attach it to all attempts.

**For recoverable downloads**, submit a task once and save its public `task_id`. On a failed download, retry only the artifact GET for that job while the file is valid. Task hooks can read the client's retry counter directly. They need no forwarding rule. If a POST might already have succeeded, check the gateway log before resubmitting. An unknown task status can hold the reservation until the next conclusive poll or the gateway timeout.

Speech has no persistent gateway task ID. A blocked retry cannot recover audio lost on the first attempt. Repeating a POST without a marker, resetting the counter or replaying a request in a proxy can create another charge. An `Idempotency-Key` alone does not provide deduplication on this host. A new request with identical content can be intentional. The plugin never suppresses it based on the text alone.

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
