---
changelogVersion: 1
plugin: "bddiudiu_minimax-tts"
version: "1.0.0"
locale: en
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [1.0.0]

### Added

- Synthesize speech with eight HD and Turbo models in the MiniMax Speech 2.8, 2.6, 02, and 01 families.
- Get an audio URL from `POST /v1/t2a_v2` or submit long text to `POST /v1/t2a_async_v2` and retrieve the result with a public task ID.
- Submit either mode to `POST /v1/tasks/bddiudiu_minimax-tts` and download completed files through the gateway.
- Price tasks by weighted characters and use reported MiniMax usage at completion. Synchronous tasks also report first-use custom voice counts when available.
- Request binary audio or SSE through `POST /v1/audio/speech` with ordinary audio relay pricing.
