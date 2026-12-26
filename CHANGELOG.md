---
changelogVersion: 1
plugin: "bddiudiu_minimax-tts"
version: "1.0.1"
locale: en
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [1.0.1]

### Changed

- Speech returns HTTP 424 for ambiguous provider failures and malformed audio before output starts.

### Fixed

- Block automatic resubmission when a client sends a nonzero retry count, while leaving task queries and downloads available.

### Migration

- Forward `X-Stainless-Retry-Count` from the client using the channel header override in the usage guide. Speech requires a zero counter on the first request.
- Use a task endpoint if the client cannot send the counter or needs a recoverable download.
