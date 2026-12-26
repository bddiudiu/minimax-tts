---
changelogVersion: 1
plugin: "bddiudiu_minimax-tts"
version: "1.0.2"
locale: en
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [1.0.2]

### Changed

- Call `/v1/audio/speech` without a retry counter or a channel header override.
- Continue to reject nonzero and invalid counters when the channel forwards them.

### Migration

- Keep the dynamic override for clients that increment `X-Stainless-Retry-Count`. If the counter is unavailable, disable automatic retries of synthesis POSTs.
