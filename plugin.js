// MiniMax Text-to-Speech (T2A) plugin for New API.
// Docs:
// - https://platform.minimax.cn/docs/api-reference/speech-t2a-http
// - https://platform.minimax.cn/docs/api-reference/speech-t2a-async-create
// - https://platform.minimax.cn/docs/api-reference/speech-t2a-async-query
// - https://platform.minimax.cn/docs/api-reference/file-management-retrieve-content

export const meta = {
  apiVersion: 1,
  key: "bddiudiu_minimax-tts",
  name: {
    en: "MiniMax TTS",
    zh: "MiniMax 语音合成",
  },
  icon: "Minimax.Color",
  version: "1.0.1",
  author: {
    name: "bddiudiu",
    url: "https://github.com/bddiudiu",
  },
  description: {
    en: "MiniMax synchronous and async speech synthesis with character billing",
    zh: "MiniMax 同步与异步长文本语音合成及字符计费",
  },
  baseUrl: "https://api.minimax.cn",
  auth: "api_key",
  keyHint: { en: "MiniMax API key without the Bearer prefix", zh: "MiniMax API 密钥，无需填写 Bearer 前缀" },
  models: [
    "speech-2.8-hd",
    "speech-2.8-turbo",
    "speech-2.6-hd",
    "speech-2.6-turbo",
    "speech-02-hd",
    "speech-02-turbo",
    "speech-01-hd",
    "speech-01-turbo",
  ],
  fetchMode: "per_task",
  routes: [
    {
      method: "POST",
      path: "/v1/t2a_v2",
      type: "submit",
      action: "t2a_sync",
      decode: "createSyncSpeech",
      render: "syncSpeechCreated",
      models: [
        "speech-2.8-hd",
        "speech-2.8-turbo",
        "speech-2.6-hd",
        "speech-2.6-turbo",
        "speech-02-hd",
        "speech-02-turbo",
        "speech-01-hd",
        "speech-01-turbo",
      ],
    },
    {
      method: "POST",
      path: "/v1/t2a_async_v2",
      type: "submit",
      action: "t2a_async",
      decode: "createAsyncSpeech",
      render: "asyncTaskCreated",
      models: [
        "speech-2.8-hd",
        "speech-2.8-turbo",
        "speech-2.6-hd",
        "speech-2.6-turbo",
        "speech-02-hd",
        "speech-02-turbo",
        "speech-01-hd",
        "speech-01-turbo",
      ],
    },
    {
      method: "GET",
      path: "/v1/query/t2a_async_query_v2",
      type: "query",
      taskIdParam: "task_id",
      render: "asyncTaskStatus",
    },
    {
      method: "GET",
      path: "/v1/files/retrieve",
      type: "query",
      taskIdParam: "file_id",
      render: "fileRetrieve",
    },
  ],
  relay: [
    {
      incoming_path: "/v1/audio/speech",
      upstream_path: "/v1/t2a_v2",
      converter: "plugin",
      models: [
        "speech-2.8-hd",
        "speech-2.8-turbo",
        "speech-2.6-hd",
        "speech-2.6-turbo",
        "speech-02-hd",
        "speech-02-turbo",
        "speech-01-hd",
        "speech-01-turbo",
      ],
    },
  ],
  usageSchema: {
    characters: {
      type: "number",
      unit: "token",
      description: {
        en: "Speech synthesis unit price",
        zh: "语音合成单价",
      },
    },
    custom_voices: {
      type: "number",
      unit: "count",
      unitLabel: {
        en: "voice",
        zh: "音色",
      },
      description: {
        en: "First-use custom voice unit price",
        zh: "首次使用自定义音色单价",
      },
    },
  },
  usageExamples: [
    {
      label: "10,000 characters",
      facts: {
        characters: 10000,
        custom_voices: 0,
      },
    },
    {
      label: "100,000 characters (async)",
      facts: {
        characters: 100000,
        custom_voices: 0,
      },
    },
    {
      label: "10,000 characters + 1 custom voice",
      facts: {
        characters: 10000,
        custom_voices: 1,
      },
    },
  ],
};

const SPEECH_26_MODELS = ["speech-2.6-hd", "speech-2.6-turbo"];
const LEGACY_01_02_MODELS = ["speech-02-hd", "speech-02-turbo", "speech-01-hd", "speech-01-turbo"];
const LEGACY_UNSUPPORTED_LANGUAGES = ["Persian", "Filipino", "Tamil"];

const VALID_EMOTIONS = [
  "happy",
  "sad",
  "angry",
  "fearful",
  "disgusted",
  "surprised",
  "calm",
  "fluent",
  "whisper",
];

const VALID_LANGUAGES = [
  "Chinese",
  "Chinese,Yue",
  "English",
  "Arabic",
  "Russian",
  "Spanish",
  "French",
  "Portuguese",
  "German",
  "Turkish",
  "Dutch",
  "Ukrainian",
  "Vietnamese",
  "Indonesian",
  "Japanese",
  "Italian",
  "Korean",
  "Thai",
  "Polish",
  "Romanian",
  "Greek",
  "Czech",
  "Finnish",
  "Hindi",
  "Bulgarian",
  "Danish",
  "Hebrew",
  "Malay",
  "Persian",
  "Slovak",
  "Swedish",
  "Croatian",
  "Filipino",
  "Hungarian",
  "Norwegian",
  "Slovenian",
  "Catalan",
  "Nynorsk",
  "Tamil",
  "Afrikaans",
  "auto",
];

const VALID_AUDIO_FORMATS = ["mp3", "pcm", "flac", "wav", "pcmu_raw", "pcmu_wav", "opus"];
const RELAY_AUDIO_FORMATS = ["mp3", "wav", "flac", "pcm", "opus"];
const VOICE_MODIFY_FORMATS = ["mp3", "wav", "flac"];
const VOICE_MODIFY_EFFECTS = ["spacious_echo", "auditorium_echo", "lofi_telephone", "robotic"];
const STANDARD_SAMPLE_RATES = [8000, 16000, 22050, 24000, 32000, 44100];
const OPUS_SAMPLE_RATES = [8000, 12000, 16000, 24000, 48000];
const VALID_BITRATES = [32000, 64000, 128000, 256000];

const OPENAI_VOICE_MAP = {
  alloy: "male-qn-qingse",
  echo: "male-qn-jingying",
  fable: "audiobook_male_1",
  onyx: "male-qn-badao",
  nova: "female-shaonv",
  shimmer: "female-tianmei",
  ash: "male-qn-daxuesheng",
  coral: "female-chengshu",
  sage: "female-yujie",
};

const FORMAT_MIME_MAP = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  flac: "audio/flac",
  pcm: "audio/pcm",
  pcmu_raw: "audio/pcm",
  pcmu_wav: "audio/wav",
  opus: "audio/ogg",
};

const MIME_EXT_MAP = {
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/flac": "flac",
  "audio/pcm": "pcm",
  "audio/ogg": "opus",
};

const SYNC_ALLOWED_KEYS = [
  "model",
  "mode",
  "text",
  "input",
  "voice",
  "speed",
  "response_format",
  "stream",
  "stream_format",
  "output_format",
  "voice_setting",
  "audio_setting",
  "pronunciation_dict",
  "timbre_weights",
  "language_boost",
  "text_normalization_mode",
  "voice_modify",
  "subtitle_enable",
  "subtitle_type",
  "aigc_watermark",
];

const ASYNC_ALLOWED_KEYS = [
  "model",
  "mode",
  "text",
  "input",
  "voice",
  "speed",
  "response_format",
  "voice_setting",
  "audio_setting",
  "pronunciation_dict",
  "language_boost",
  "voice_modify",
  "aigc_watermark",
];

const RELAY_ALLOWED_KEYS = [
  "model",
  "input",
  "text",
  "voice",
  "speed",
  "response_format",
  "stream",
  "stream_format",
  "voice_setting",
  "audio_setting",
  "pronunciation_dict",
  "timbre_weights",
  "language_boost",
  "text_normalization_mode",
  "voice_modify",
  "aigc_watermark",
];

const MINIMAX_ERROR_REASONS = {
  1000: "Unknown upstream error",
  1001: "Request timed out",
  1002: "Rate limit exceeded",
  1004: "Authentication failed; check the channel API key and MiniMax API region",
  1008: "Insufficient MiniMax account balance",
  1013: "Internal upstream service error",
  1024: "Internal upstream error",
  1026: "Input rejected by content moderation",
  1027: "Output rejected by content moderation",
  1033: "Upstream service error",
  1039: "Token or character rate limit exceeded",
  1042: "Too many invisible or invalid input characters",
  1045: "Task concurrency limit exceeded",
  2013: "Invalid request parameters",
  20132: "Invalid voice_id or voice sample",
  2014: "Empty input",
  2022: "Model unavailable or access denied",
  2042: "Access to voice_id denied",
  2043: "The model does not support this voice_id",
  2049: "Invalid MiniMax API key",
  2053: "Insufficient MiniMax credits",
  2054: "voice_id does not exist",
  2061: "The current plan does not support this model",
  2064: "Upstream service is busy",
  2066: "Request processing timed out",
  2067: "Plan quota exhausted and automatic credit consumption is disabled",
  2068: "The current plan tier does not support this model",
  2069: "The model has been retired",
};

const TRANSIENT_MINIMAX_CODES = [1001, 1002, 1024, 1033, 1039, 1045, 2064, 2066];

function hasOwn(obj, key) {
  return obj !== null && obj !== undefined && Object.prototype.hasOwnProperty.call(obj, key);
}

function plainObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}

function trimmed(value) {
  return typeof value === "string" ? value.trim() : "";
}

// A rounded JSON number may identify a different job. Preserve decimal strings
// exactly, and accept numeric IDs only when the runtime can represent them.
function normalizeId(value) {
  if (Number.isSafeInteger(value) && value > 0) return String(value);
  if (typeof value !== "string" || !/^[1-9][0-9]{0,18}$/.test(value)) return "";
  if (value.length === 19 && value > "9223372036854775807") return "";
  return value;
}

function safeMiniMaxError(code) {
  return (
    "MiniMax speech synthesis failed (status_code=" +
    code +
    "): " +
    (hasOwn(MINIMAX_ERROR_REASONS, code) ? MINIMAX_ERROR_REASONS[code] : "See the MiniMax error code documentation")
  );
}

function httpStatusForMiniMaxCode(code) {
  if (code === 1004 || code === 2049) return 401;
  if (code === 1008 || code === 2053 || code === 2067) return 402;
  if (
    code === 1026 ||
    code === 1042 ||
    code === 2013 ||
    code === 2014 ||
    code === 2022 ||
    code === 2042 ||
    code === 2043 ||
    code === 2054 ||
    code === 2061 ||
    code === 2068 ||
    code === 2069 ||
    code === 20132
  ) {
    return 400;
  }
  return 424;
}

function bearerAuth(ctx) {
  const apiKey = trimmed(ctx && ctx.apiKey);
  if (apiKey) return "Bearer " + apiKey;
  const header = trimmed(ctx && ctx.authHeader);
  if (!header) throw new Error("Missing MiniMax API key");
  if (/^Bearer\s+/i.test(header)) {
    const token = header.replace(/^Bearer\s+/i, "").trim();
    if (!token) throw new Error("Missing MiniMax API key");
    return "Bearer " + token;
  }
  return "Bearer " + header;
}

function cleanBaseUrl(ctx) {
  const base = trimmed(ctx && ctx.baseUrl).replace(/\/+$/, "");
  if (!base) throw new Error("Missing channel baseUrl");
  return base;
}

function mimeTypeForFormat(format) {
  return hasOwn(FORMAT_MIME_MAP, format) ? FORMAT_MIME_MAP[format] : "audio/mpeg";
}

function extForMimeType(mimeType) {
  return hasOwn(MIME_EXT_MAP, mimeType) ? MIME_EXT_MAP[mimeType] : "mp3";
}

function validHttpsUrl(value) {
  return typeof value === "string" && value.length <= 65536 &&
    /^https:\/\/[a-z0-9.-]+(?::[0-9]+)?\/[^\s#\\]*$/i.test(value);
}

function validUsageCharacters(value, asyncTask = false) {
  const limit = asyncTask ? 100000 : 19998;
  return Number.isInteger(value) && value >= 0 && value <= limit;
}

function validVoiceCount(value) {
  // One voice, or up to four entries in timbre_weights.
  return Number.isInteger(value) && value >= 0 && value <= 4;
}

// Convert the raw bytes directly. Parsing individual pairs with parseInt
// accepts partial bytes such as "fZ" and can silently corrupt the output.
function hexToBase64(hex) {
  if (typeof hex !== "string" || !hex) return null;
  try {
    return Uint8Array.fromHex(hex).toBase64();
  } catch (_) {
    return null;
  }
}

// Counts Unicode code points with MiniMax billing rules: Han = 2, all other code points = 1.
function billableCharacters(text, action) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("text must be a non-empty string");
  }
  let codePoints = 0;
  let weighted = 0;
  for (const ch of text) {
    codePoints += 1;
    if (action === "t2a_sync" && codePoints >= 10000) {
      throw new Error("input must contain fewer than 10000 Unicode characters");
    }
    const cp = ch.codePointAt(0);
    if (cp >= 0xd800 && cp <= 0xdfff) {
      throw new Error("input contains an invalid Unicode character");
    }
    weighted += /\p{Script=Han}/u.test(ch) ? 2 : 1;
    if (action === "t2a_async" && weighted > 100000) {
      throw new Error("text must not exceed 100000 billable characters");
    }
  }
  return weighted;
}

function resolveAction(ctx) {
  if (ctx && (ctx.action === "t2a_sync" || ctx.action === "t2a_async")) {
    return ctx.action;
  }
  const body = plainObject(ctx && ctx.requestBody);
  if (!body) return "t2a_sync";
  if (body.mode !== undefined) {
    if (body.mode !== "sync" && body.mode !== "async") {
      throw new Error("mode must be sync or async");
    }
    return body.mode === "async" ? "t2a_async" : "t2a_sync";
  }
  return "t2a_sync";
}

function validateModelSpecificOptions(model, voiceSetting, languageBoost) {
  if (!meta.models.includes(model)) return;
  if (voiceSetting && voiceSetting.emotion !== undefined) {
    const emotion = voiceSetting.emotion;
    if (emotion === "whisper" && !SPEECH_26_MODELS.includes(model)) {
      throw new Error("emotion whisper is only supported by speech-2.6-hd and speech-2.6-turbo");
    }
    if (emotion === "fluent" && LEGACY_01_02_MODELS.includes(model)) {
      throw new Error("emotion fluent is not supported by " + model);
    }
  }
  if (languageBoost !== undefined && LEGACY_01_02_MODELS.includes(model) && LEGACY_UNSUPPORTED_LANGUAGES.includes(languageBoost)) {
    throw new Error("language_boost " + languageBoost + " is not supported by " + model);
  }
}

function normalizeTimbreWeights(raw) {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 4) {
    throw new Error("timbre_weights must be an array of 1 to 4 entries");
  }
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const item = plainObject(raw[i]);
    if (!item) throw new Error("timbre_weights entries must be objects");
    const vid = trimmed(item.voice_id);
    if (!vid || vid.length > 256) throw new Error("timbre_weights voice_id must be a non-empty string");
    if (typeof item.weight !== "number" || !Number.isInteger(item.weight) || item.weight < 1 || item.weight > 100) {
      throw new Error("timbre_weights weight must be an integer between 1 and 100");
    }
    out.push({ voice_id: vid, weight: item.weight });
  }
  return out;
}

function normalizePronunciationDict(raw) {
  const dict = plainObject(raw);
  if (!dict) throw new Error("pronunciation_dict must be an object");
  for (const key of Object.keys(dict)) {
    if (key !== "tone") throw new Error("Unsupported pronunciation_dict field: " + key);
  }
  if (dict.tone === undefined) return undefined;
  if (!Array.isArray(dict.tone)) throw new Error("pronunciation_dict.tone must be an array of strings");
  const tone = [];
  for (let i = 0; i < dict.tone.length; i++) {
    if (typeof dict.tone[i] !== "string" || !dict.tone[i].trim()) {
      throw new Error("pronunciation_dict.tone entries must be non-empty strings");
    }
    tone.push(dict.tone[i]);
  }
  return { tone: tone };
}

function normalizeVoiceModify(raw, format) {
  const mod = plainObject(raw);
  if (!mod) throw new Error("voice_modify must be an object");
  if (!VOICE_MODIFY_FORMATS.includes(format)) {
    throw new Error("voice_modify is only supported with mp3, wav, or flac output format");
  }
  const out = {};
  for (const key of Object.keys(mod)) {
    if (!["pitch", "intensity", "timbre", "sound_effects"].includes(key)) {
      throw new Error("Unsupported voice_modify field: " + key);
    }
  }
  for (const numKey of ["pitch", "intensity", "timbre"]) {
    if (mod[numKey] !== undefined) {
      const val = mod[numKey];
      if (typeof val !== "number" || !Number.isInteger(val) || val < -100 || val > 100) {
        throw new Error("voice_modify." + numKey + " must be an integer between -100 and 100");
      }
      out[numKey] = val;
    }
  }
  if (mod.sound_effects !== undefined) {
    if (typeof mod.sound_effects !== "string" || !VOICE_MODIFY_EFFECTS.includes(mod.sound_effects)) {
      throw new Error("Unsupported voice_modify.sound_effects value");
    }
    out.sound_effects = mod.sound_effects;
  }
  return out;
}

function resolveVoiceId(voiceValue, mapOpenAIVoice) {
  const v = trimmed(voiceValue);
  if (!v) return "";
  if (v.length > 256) throw new Error("voice_id must be at most 256 characters");
  if (mapOpenAIVoice) {
    const lower = v.toLowerCase();
    if (hasOwn(OPENAI_VOICE_MAP, lower)) return OPENAI_VOICE_MAP[lower];
  }
  return v;
}

function normalizeSpeechRequest(rawBody, action, model, options) {
  const isRelay = options.isRelay;
  const body = plainObject(rawBody);
  if (!body) throw new Error("JSON object required");

  if (body.callback_url !== undefined && body.callback_url !== null) {
    throw new Error("callback_url is not supported; poll the task instead");
  }
  if (body.text_file_id !== undefined && body.text_file_id !== null) {
    throw new Error("text_file_id is not supported on a shared gateway; pass text directly");
  }

  if (body.mode !== undefined && body.mode !== (action === "t2a_async" ? "async" : "sync")) {
    throw new Error("mode conflicts with the selected speech endpoint");
  }

  const allowedKeys = isRelay ? RELAY_ALLOWED_KEYS : action === "t2a_async" ? ASYNC_ALLOWED_KEYS : SYNC_ALLOWED_KEYS;
  for (const key of Object.keys(body)) {
    if (!allowedKeys.includes(key)) {
      throw new Error("Unsupported speech option: " + key);
    }
  }

  if (!isRelay) {
    if (body.stream !== undefined && body.stream !== false) {
      throw new Error("Streaming speech is not supported on the task route; use POST /v1/audio/speech for streaming");
    }
    if (body.stream_format !== undefined && body.stream_format !== "audio") {
      throw new Error("stream_format must be audio on the task route");
    }
    if (body.output_format !== undefined && body.output_format !== "url") {
      throw new Error("Task route requires output_format to be url; use POST /v1/audio/speech for binary audio");
    }
  } else {
    if (body.stream !== undefined && typeof body.stream !== "boolean") {
      throw new Error("stream must be a boolean");
    }
    if (body.stream_format !== undefined && body.stream_format !== "audio" && body.stream_format !== "sse") {
      throw new Error("stream_format must be audio or sse");
    }
  }

  const hasText = body.text !== undefined;
  const hasInput = body.input !== undefined;
  if (hasText && hasInput && body.text !== body.input) {
    throw new Error("Provide either text or input, not conflicting values");
  }
  const text = hasText ? body.text : body.input;
  const characters = billableCharacters(text, action);

  let timbreWeights;
  if (body.timbre_weights !== undefined) {
    timbreWeights = normalizeTimbreWeights(body.timbre_weights);
  }

  const rawVoiceSetting = body.voice_setting !== undefined ? plainObject(body.voice_setting) : null;
  if (body.voice_setting !== undefined && !rawVoiceSetting) {
    throw new Error("voice_setting must be an object");
  }
  const allowedVoiceFields =
    action === "t2a_async"
      ? ["voice_id", "speed", "vol", "pitch", "emotion", "english_normalization"]
      : ["voice_id", "speed", "vol", "pitch", "emotion", "text_normalization", "latex_read"];
  if (rawVoiceSetting) {
    for (const key of Object.keys(rawVoiceSetting)) {
      if (!allowedVoiceFields.includes(key)) {
        throw new Error("Unsupported voice_setting field: " + key);
      }
    }
  }

  if (rawVoiceSetting && rawVoiceSetting.voice_id !== undefined && body.voice !== undefined) {
    throw new Error("Provide either voice or voice_setting.voice_id");
  }
  if (rawVoiceSetting && rawVoiceSetting.speed !== undefined && body.speed !== undefined) {
    throw new Error("Provide either speed or voice_setting.speed");
  }
  const mapOpenAI = body.voice !== undefined;
  const voiceIdSource = rawVoiceSetting && rawVoiceSetting.voice_id !== undefined ? rawVoiceSetting.voice_id : body.voice;
  const voiceId = voiceIdSource === undefined ? "" : resolveVoiceId(voiceIdSource, mapOpenAI);
  if (timbreWeights && voiceId) {
    throw new Error("Leave voice_id empty when using timbre_weights");
  }
  if (!voiceId && !timbreWeights) {
    throw new Error("voice_setting.voice_id or voice is required");
  }

  const speedVal = rawVoiceSetting && rawVoiceSetting.speed !== undefined ? rawVoiceSetting.speed : body.speed !== undefined ? body.speed : 1;
  if (typeof speedVal !== "number" || !Number.isFinite(speedVal) || speedVal < 0.5 || speedVal > 2) {
    throw new Error("speed must be between 0.5 and 2");
  }

  const volVal = rawVoiceSetting && rawVoiceSetting.vol !== undefined ? rawVoiceSetting.vol : 1;
  if (typeof volVal !== "number" || !Number.isFinite(volVal) || volVal <= 0 || volVal > 10) {
    throw new Error("voice_setting.vol must be greater than 0 and at most 10");
  }

  const pitchVal = rawVoiceSetting && rawVoiceSetting.pitch !== undefined ? rawVoiceSetting.pitch : 0;
  if (typeof pitchVal !== "number" || !Number.isInteger(pitchVal) || pitchVal < -12 || pitchVal > 12) {
    throw new Error("voice_setting.pitch must be an integer between -12 and 12");
  }

  const voiceSetting = {
    voice_id: voiceId,
    speed: speedVal,
    vol: volVal,
    pitch: pitchVal,
  };

  if (rawVoiceSetting && rawVoiceSetting.emotion !== undefined && rawVoiceSetting.emotion !== null) {
    if (typeof rawVoiceSetting.emotion !== "string" || !VALID_EMOTIONS.includes(rawVoiceSetting.emotion)) {
      throw new Error("Unsupported voice_setting.emotion value");
    }
    voiceSetting.emotion = rawVoiceSetting.emotion;
  }
  if (rawVoiceSetting && rawVoiceSetting.text_normalization !== undefined) {
    if (typeof rawVoiceSetting.text_normalization !== "boolean") {
      throw new Error("voice_setting.text_normalization must be a boolean");
    }
    voiceSetting.text_normalization = rawVoiceSetting.text_normalization;
  }
  if (rawVoiceSetting && rawVoiceSetting.latex_read !== undefined) {
    if (typeof rawVoiceSetting.latex_read !== "boolean") {
      throw new Error("voice_setting.latex_read must be a boolean");
    }
    voiceSetting.latex_read = rawVoiceSetting.latex_read;
  }
  if (rawVoiceSetting && rawVoiceSetting.english_normalization !== undefined) {
    if (typeof rawVoiceSetting.english_normalization !== "boolean") {
      throw new Error("voice_setting.english_normalization must be a boolean");
    }
    voiceSetting.english_normalization = rawVoiceSetting.english_normalization;
  }

  let languageBoost;
  if (body.language_boost !== undefined && body.language_boost !== null) {
    if (typeof body.language_boost !== "string" || !VALID_LANGUAGES.includes(body.language_boost)) {
      throw new Error("Unsupported language_boost value");
    }
    languageBoost = body.language_boost;
  }

  if (model) {
    validateModelSpecificOptions(model, voiceSetting, languageBoost);
  }

  const rawAudioSetting = body.audio_setting !== undefined ? plainObject(body.audio_setting) : null;
  if (body.audio_setting !== undefined && !rawAudioSetting) {
    throw new Error("audio_setting must be an object");
  }
  const allowedAudioFields =
    action === "t2a_async"
      ? ["audio_sample_rate", "sample_rate", "bitrate", "format", "channel"]
      : ["sample_rate", "audio_sample_rate", "bitrate", "format", "channel", "force_cbr"];
  if (rawAudioSetting) {
    for (const key of Object.keys(rawAudioSetting)) {
      if (!allowedAudioFields.includes(key)) {
        throw new Error("Unsupported audio_setting field: " + key);
      }
    }
  }

  if (rawAudioSetting && rawAudioSetting.format !== undefined && body.response_format !== undefined &&
      rawAudioSetting.format !== body.response_format) {
    throw new Error("Conflicting audio formats");
  }
  if (rawAudioSetting && rawAudioSetting.audio_sample_rate !== undefined && rawAudioSetting.sample_rate !== undefined &&
      rawAudioSetting.audio_sample_rate !== rawAudioSetting.sample_rate) {
    throw new Error("Conflicting audio sample rates");
  }
  const formatRaw =
    rawAudioSetting && rawAudioSetting.format !== undefined
      ? rawAudioSetting.format
      : body.response_format !== undefined
        ? body.response_format
        : "mp3";
  const allowedFormats = isRelay ? RELAY_AUDIO_FORMATS : VALID_AUDIO_FORMATS;
  if (typeof formatRaw !== "string" || !allowedFormats.includes(formatRaw)) {
    throw new Error("Unsupported audio format: " + String(formatRaw));
  }
  const format = formatRaw;

  const sampleRateInput =
    rawAudioSetting && rawAudioSetting.audio_sample_rate !== undefined
      ? rawAudioSetting.audio_sample_rate
      : rawAudioSetting && rawAudioSetting.sample_rate !== undefined
        ? rawAudioSetting.sample_rate
        : undefined;
  // The OpenAI audio handler measures raw PCM as 24 kHz, 16-bit mono.
  const relayPCM = isRelay && format === "pcm";
  let defaultSampleRate = 32000;
  if (format === "opus" || relayPCM) defaultSampleRate = 24000;
  if (format === "pcmu_raw" || format === "pcmu_wav") defaultSampleRate = 8000;
  const sampleRate = sampleRateInput === undefined ? defaultSampleRate : sampleRateInput;
  if (format === "opus") {
    if (!OPUS_SAMPLE_RATES.includes(sampleRate)) {
      throw new Error("opus format requires sample rate in 8000, 12000, 16000, 24000, or 48000");
    }
  } else if (format === "pcmu_raw" || format === "pcmu_wav") {
    if (sampleRate !== 8000) {
      throw new Error(format + " format requires sample rate 8000");
    }
  } else if (!STANDARD_SAMPLE_RATES.includes(sampleRate)) {
    throw new Error("Unsupported audio sample rate");
  }

  const bitrate = rawAudioSetting && rawAudioSetting.bitrate !== undefined ? rawAudioSetting.bitrate : 128000;
  if (!VALID_BITRATES.includes(bitrate)) {
    throw new Error("Unsupported audio bitrate");
  }

  const defaultChannel = action === "t2a_async" ? 2 : 1;
  const channel = rawAudioSetting && rawAudioSetting.channel !== undefined ? rawAudioSetting.channel : defaultChannel;
  if (channel !== 1 && channel !== 2) {
    throw new Error("audio_setting.channel must be 1 or 2");
  }

  if (relayPCM && (sampleRate !== 24000 || channel !== 1)) {
    throw new Error("Speech PCM output requires 24000 Hz mono audio");
  }

  const audioSetting =
    action === "t2a_async"
      ? { audio_sample_rate: sampleRate, bitrate: bitrate, format: format, channel: channel }
      : { sample_rate: sampleRate, bitrate: bitrate, format: format, channel: channel };

  if (rawAudioSetting && rawAudioSetting.force_cbr !== undefined) {
    if (typeof rawAudioSetting.force_cbr !== "boolean") {
      throw new Error("audio_setting.force_cbr must be a boolean");
    }
    audioSetting.force_cbr = rawAudioSetting.force_cbr;
  }

  const normalized = {
    text,
    voice_setting: voiceSetting,
    audio_setting: audioSetting,
  };

  if (timbreWeights) normalized.timbre_weights = timbreWeights;
  if (languageBoost !== undefined) normalized.language_boost = languageBoost;
  if (body.pronunciation_dict !== undefined) {
    const pd = normalizePronunciationDict(body.pronunciation_dict);
    if (pd) normalized.pronunciation_dict = pd;
  }
  if (body.voice_modify !== undefined) {
    normalized.voice_modify = normalizeVoiceModify(body.voice_modify, format);
  }
  if (body.text_normalization_mode !== undefined) {
    if (body.text_normalization_mode !== "basic" && body.text_normalization_mode !== "quality") {
      throw new Error("text_normalization_mode must be basic or quality");
    }
    normalized.text_normalization_mode = body.text_normalization_mode;
  }
  if (body.subtitle_enable !== undefined) {
    if (typeof body.subtitle_enable !== "boolean") {
      throw new Error("subtitle_enable must be a boolean");
    }
    normalized.subtitle_enable = body.subtitle_enable;
  }
  if (body.subtitle_type !== undefined) {
    if (!["sentence", "word"].includes(body.subtitle_type)) {
      throw new Error("Non-streaming subtitle_type must be sentence or word");
    }
    normalized.subtitle_type = body.subtitle_type;
  }
  if (body.aigc_watermark !== undefined) {
    if (typeof body.aigc_watermark !== "boolean") {
      throw new Error("aigc_watermark must be a boolean");
    }
    normalized.aigc_watermark = body.aigc_watermark;
  }

  return { body: normalized, characters };
}

function decodeNativeSubmit(ctx, action) {
  rejectAutomaticResubmit(ctx && ctx.requestHeaders);
  if (!ctx || !ctx.body || ctx.body.kind !== "json") {
    throw new Error("JSON body required");
  }
  const raw = plainObject(ctx.body.value);
  if (!raw) throw new Error("JSON object required");
  const model = trimmed(raw.model);
  if (!model) throw new Error("model is required");
  const { body: normalized } = normalizeSpeechRequest(raw, action, model, { isRelay: false });
  return {
    kind: "submit",
    model: model,
    action: action,
    requestBody: normalized,
  };
}

export const native = {
  createSyncSpeech: function (ctx) {
    return decodeNativeSubmit(ctx, "t2a_sync");
  },
  syncSpeechCreated: function (_ctx, task) {
    const data = plainObject(task && task.data) || {};
    const out = {
      data: data.data || null,
      extra_info: data.extra_info || {},
      base_resp: data.base_resp || { status_code: 0, status_msg: "success" },
      task_id: task.task_id,
    };
    if (typeof data.trace_id === "string" && data.trace_id) {
      out.trace_id = data.trace_id;
    }
    return out;
  },
  createAsyncSpeech: function (ctx) {
    return decodeNativeSubmit(ctx, "t2a_async");
  },
  // Native file lookups are authorized by public gateway task ID. Only the
  // driver's content request uses MiniMax's private numeric file ID.
  asyncTaskCreated: function (_ctx, task) {
    const data = plainObject(task && task.data) || {};
    const out = {
      task_id: task.task_id,
      file_id: task.task_id,
      base_resp: data.base_resp || { status_code: 0, status_msg: "success" },
    };
    if (validUsageCharacters(data.usage_characters, true)) {
      out.usage_characters = data.usage_characters;
    }
    return out;
  },
  asyncTaskStatus: function (_ctx, task) {
    const data = plainObject(task && task.data) || {};
    let status = "Unknown";
    if (task.status === "SUCCESS") {
      status = "Success";
    } else if (["NOT_START", "SUBMITTED", "QUEUED", "IN_PROGRESS"].includes(task.status)) {
      status = "Processing";
    } else if (task.status === "FAILURE") {
      const rawStatus = typeof data.status === "string" ? data.status.toLowerCase() : "";
      status = rawStatus === "expired" ? "Expired" : "Failed";
    }
    const out = {
      task_id: task.task_id,
      status: status,
      base_resp: { status_code: 0, status_msg: "success" },
    };
    if (task.status === "SUCCESS") {
      out.file_id = task.task_id;
    }
    return out;
  },
  fileRetrieve: function (ctx, task) {
    const audio = ctx && ctx.artifacts ? ctx.artifacts.audio : null;
    if (!audio || !trimmed(audio.url)) {
      throw new Error("artifact_not_found");
    }
    const ext = extForMimeType(audio.mimeType || "audio/mpeg");
    return {
      file: {
        file_id: task.task_id,
        filename: task.task_id + "." + ext,
        purpose: "t2a_async",
        download_url: audio.url,
      },
      base_resp: { status_code: 0, status_msg: "success" },
    };
  },
  error: function (_ctx, error) {
    const status = error && error.httpStatus ? error.httpStatus : 500;
    let code = 1000;
    if (status === 400 || status === 404 || status === 413) code = 2013;
    else if (status === 401 || status === 403) code = 1004;
    else if (status === 429) code = 1002;
    else if (status >= 500) code = 1013;
    return {
      __status: 200,
      __body: {
        base_resp: {
          status_code: code,
          status_msg: (error && error.message) || "MiniMax speech request failed",
        },
      },
    };
  },
};

// New API exposes client headers to task hooks. For provider requests the
// channel must replace the sentinel with the client header before signRequest.
// Never block a poll or an artifact download, only a repeated submission.
function rejectAutomaticResubmit(headers) {
  for (const name of Object.keys(headers || {})) {
    if (name.toLowerCase() !== "x-stainless-retry-count") continue;
    const count = String(headers[name]).trim();
    if (count === "unverified") {
      throw new Error("Speech requires X-Stainless-Retry-Count. Forward the client header in the channel settings.");
    }
    if (count !== "0") {
      throw new Error("Automatic speech resubmission blocked. Check the original job before submitting another request.");
    }
  }
}

export function signRequest(_ctx, request) {
  if (request.method === "POST") rejectAutomaticResubmit(request.headers);
  return {};
}

export function buildSubmitRequest(ctx) {
  rejectAutomaticResubmit(ctx.requestHeaders);
  const action = resolveAction(ctx);
  const model = trimmed(ctx && (ctx.upstreamModel || ctx.model));
  if (!meta.models.includes(model)) {
    throw new Error("Unsupported MiniMax speech model: " + model);
  }
  const { body: normalized } = normalizeSpeechRequest(ctx.requestBody, action, model, { isRelay: false });
  const base = cleanBaseUrl(ctx);
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: bearerAuth(ctx),
  };

  if (action === "t2a_async") {
    const asyncBody = Object.assign({ model: model }, normalized);
    return {
      url: base + "/v1/t2a_async_v2",
      method: "POST",
      headers: headers,
      body: asyncBody,
      action: "t2a_async",
    };
  }

  const syncBody = Object.assign({ model: model, stream: false, output_format: "url" }, normalized);
  return {
    url: base + "/v1/t2a_v2",
    method: "POST",
    headers: headers,
    body: syncBody,
    action: "t2a_sync",
  };
}

export function extractUsage(ctx) {
  if (ctx && ctx.usagePurpose === "billing_ratios") return null;
  rejectAutomaticResubmit(ctx && ctx.requestHeaders);
  const action = resolveAction(ctx);
  const model = trimmed(ctx && (ctx.upstreamModel || ctx.model));
  const { characters } = normalizeSpeechRequest(ctx.requestBody, action, model, { isRelay: false });
  return { characters, custom_voices: 0 };
}

function validateMiniMaxBaseResp(body) {
  if (!plainObject(body)) {
    throw new Error("MiniMax returned an invalid JSON response; check the channel Base URL");
  }
  const base = plainObject(body.base_resp);
  if (!base) {
    throw new Error("MiniMax response is missing base_resp; check the channel Base URL");
  }
  const code = base.status_code;
  if (!Number.isSafeInteger(code) || code < 0) {
    throw new Error("MiniMax returned an invalid base_resp.status_code");
  }
  if (code !== 0) {
    throw new Error(safeMiniMaxError(code));
  }
}

export function parseSubmitResponse(ctx, response) {
  const action = resolveAction(ctx);
  const body = response && response.body;
  validateMiniMaxBaseResp(body);

  const reqBody = plainObject(ctx && ctx.requestBody) || {};
  const reqAudioSetting = plainObject(reqBody.audio_setting) || {};
  const requestedFormat =
    typeof reqAudioSetting.format === "string" && VALID_AUDIO_FORMATS.includes(reqAudioSetting.format)
      ? reqAudioSetting.format
      : typeof reqBody.response_format === "string" && VALID_AUDIO_FORMATS.includes(reqBody.response_format)
        ? reqBody.response_format
        : "mp3";

  if (action === "t2a_async") {
    const taskId = normalizeId(body.task_id);
    if (!taskId) {
      throw new Error("MiniMax async speech response is missing task_id");
    }
    const fileId = normalizeId(body.file_id);
    const usageChars = validUsageCharacters(body.usage_characters, true) ? body.usage_characters : null;
    const taskData = {
      task_id: taskId,
      audio_format: requestedFormat,
      base_resp: { status_code: 0, status_msg: "success" },
    };
    if (fileId) taskData.file_id = fileId;
    if (usageChars !== null) taskData.usage_characters = usageChars;
    return {
      taskId: taskId,
      taskData: taskData,
      state: {
        mode: "async",
        audio_format: requestedFormat,
        file_id: fileId || null,
        usage_characters: usageChars,
      },
    };
  }

  const data = plainObject(body.data);
  const extra = plainObject(body.extra_info) || {};
  if (!data || data.status !== 2 || !validHttpsUrl(data.audio)) {
    throw new Error("MiniMax returned no completed audio URL");
  }
  if (extra.audio_format !== undefined && extra.audio_format !== requestedFormat) {
    throw new Error("MiniMax returned an unexpected audio format");
  }
  const taskId = trimmed(ctx && ctx.publicTaskId);
  if (!taskId) throw new Error("Missing gateway task ID");

  const compactData = {
    audio: data.audio,
    status: 2,
  };
  if (validHttpsUrl(data.subtitle_file)) {
    compactData.subtitle_file = data.subtitle_file;
  }

  const compactExtra = { audio_format: requestedFormat };
  for (const key of ["audio_length", "audio_sample_rate", "audio_size", "bitrate", "audio_channel"]) {
    if (Number.isSafeInteger(extra[key]) && extra[key] >= 0) compactExtra[key] = extra[key];
  }
  if (validUsageCharacters(extra.usage_characters)) compactExtra.usage_characters = extra.usage_characters;
  if (validVoiceCount(extra.usage_voice_count)) compactExtra.usage_voice_count = extra.usage_voice_count;

  const taskData = {
    data: compactData,
    extra_info: compactExtra,
    base_resp: { status_code: 0, status_msg: "success" },
  };
  if (typeof body.trace_id === "string" && body.trace_id) taskData.trace_id = body.trace_id.slice(0, 256);
  return {
    taskId,
    taskData,
    state: { mode: "sync", audio_format: requestedFormat },
    immediate: { status: "SUCCESS", progress: "100%" },
  };
}

export function buildQueryRequest(ctx) {
  const state = plainObject(ctx && ctx.state) || {};
  if (state.mode === "sync" || (ctx && ctx.action === "t2a_sync")) {
    throw new Error("Synchronous speech task has no remote task to poll");
  }
  const taskId = normalizeId(ctx && ctx.taskId);
  if (!taskId) {
    throw new Error("Missing upstream taskId");
  }
  return {
    url: cleanBaseUrl(ctx) + "/v1/query/t2a_async_query_v2?task_id=" + encodeURIComponent(taskId),
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: bearerAuth(ctx),
    },
  };
}

export function parseTaskResult(ctx, body, _response) {
  const base = plainObject(body && body.base_resp);
  if (!base || !Number.isSafeInteger(base.status_code) || base.status_code < 0) {
    return { status: "UNKNOWN" };
  }
  if (base.status_code !== 0) {
    const reason = safeMiniMaxError(base.status_code);
    if (TRANSIENT_MINIMAX_CODES.includes(base.status_code)) return { status: "UNKNOWN", reason };
    return { status: "FAILURE", progress: "100%", reason };
  }
  const taskId = normalizeId(body.task_id);
  if (ctx.taskId && (!taskId || taskId !== normalizeId(ctx.taskId))) {
    return { status: "UNKNOWN", reason: "MiniMax returned a missing or mismatched task ID" };
  }
  switch (body.status) {
    case "Processing":
      return { status: "IN_PROGRESS" };
    case "Failed":
      return { status: "FAILURE", progress: "100%", reason: "MiniMax async speech synthesis failed" };
    case "Expired":
      return { status: "FAILURE", progress: "100%", reason: "MiniMax async speech task expired" };
    case "Success": {
      // The host stores the raw poll body as task.data. The submit-time
      // format and usage have to survive in state across all polling rounds.
      const state = plainObject(ctx.state) || {};
      const fileId = normalizeId(body.file_id === undefined ? state.file_id : body.file_id);
      if (!fileId) return { status: "UNKNOWN", reason: "MiniMax reported Success without a valid file_id" };
      return {
        status: "SUCCESS",
        progress: "100%",
        state: {
          mode: "async",
          audio_format: state.audio_format,
          file_id: fileId,
          usage_characters: validUsageCharacters(state.usage_characters, true) ? state.usage_characters : null,
        },
      };
    }
    default:
      return { status: "UNKNOWN" };
  }
}

export function extractUsageOnComplete(ctx, result, data) {
  if (result && result.status && result.status !== "SUCCESS") return null;
  const state = plainObject(ctx.state) || {};
  if (state.mode === "async" || ctx.action === "t2a_async") {
    // The async API reports usage at creation, not on the poll response.
    return validUsageCharacters(state.usage_characters, true) ? { characters: state.usage_characters } : null;
  }
  const extra = plainObject(data && data.extra_info);
  if (!extra) return null;
  const facts = {};
  if (validUsageCharacters(extra.usage_characters)) facts.characters = extra.usage_characters;
  if (validVoiceCount(extra.usage_voice_count)) facts.custom_voices = extra.usage_voice_count;
  // Missing or invalid fields leave that part of the reservation unchanged.
  return Object.keys(facts).length ? facts : null;
}

export function listArtifacts(task) {
  if (!task || task.status !== "SUCCESS") return [];
  const data = plainObject(task.data) || {};
  const state = plainObject(task.state) || {};
  const extra = plainObject(data.extra_info) || {};
  if (state.mode === "async" || task.action === "t2a_async" || data.file_id !== undefined) {
    if (!normalizeId(state.file_id) && !normalizeId(data.file_id)) return [];
  } else if (!validHttpsUrl(data.data && data.data.audio)) {
    return [];
  }
  return [{ key: "audio", type: "audio", mimeType: mimeTypeForFormat(state.audio_format || extra.audio_format) }];
}

export function buildContentRequest(ctx) {
  if (ctx.artifactKey !== "audio") throw new Error("artifact_not_found");
  const data = plainObject(ctx.data) || {};
  const state = plainObject(ctx.state) || {};
  if (state.mode === "async" || ctx.action === "t2a_async" || data.file_id !== undefined) {
    const fileId = normalizeId(state.file_id) || normalizeId(data.file_id);
    if (!fileId) throw new Error("artifact_not_found");
    // Use the file content endpoint on the configured channel origin. A
    // client-supplied URL or file ID is never a destination for the API key.
    return {
      url: cleanBaseUrl(ctx) + "/v1/files/retrieve_content?file_id=" + fileId,
      method: "GET",
      headers: { Authorization: bearerAuth(ctx) },
    };
  }
  const url = data.data && data.data.audio;
  if (!validHttpsUrl(url)) throw new Error("artifact_not_found");
  return { url, method: "GET", credentialless: true };
}

// Provider converter hooks for POST /v1/audio/speech (OpenAI Speech compatibility).
export function convertRequest(_ctx, request) {
  if (!request || !plainObject(request.body)) {
    throw new Error("JSON body required");
  }
  const model = trimmed(request.model);
  if (!meta.models.includes(model)) {
    throw new Error("Unsupported MiniMax speech model: " + model);
  }
  const body = request.body;
  const { body: normalized } = normalizeSpeechRequest(body, "t2a_sync", model, { isRelay: true });
  const format = normalized.audio_setting.format;
  const isSse = body.stream_format === "sse";
  const isStream = Boolean(request.stream) || isSse || body.stream === true;

  if (isStream) {
    return {
      path: "/v1/t2a_v2",
      method: "POST",
      headers: { "X-Stainless-Retry-Count": "unverified" },
      stream: true,
      body: Object.assign(
        {
          model: model,
          stream: true,
          stream_options: { exclude_aggregated_audio: true },
        },
        normalized
      ),
      state: {
        format: format,
        sse: isSse,
      },
    };
  }

  return {
    path: "/v1/t2a_v2",
    method: "POST",
    headers: { "X-Stainless-Retry-Count": "unverified" },
    stream: false,
    body: Object.assign(
      {
        model: model,
        stream: false,
        output_format: "hex",
      },
      normalized
    ),
    state: {
      format: format,
      sse: false,
    },
  };
}

// Keep upstream bodies and messages out of client errors. MiniMax can also
// return a business error in a successful HTTP response.
function safeSpeechStatus(status) {
  if (status === 400 || status === 401 || status === 403 || status === 404 || status === 422) return status;
  return 424;
}

function speechResponseError(body, status) {
  const code = body && body.base_resp && body.base_resp.status_code;
  if (Number.isSafeInteger(code) && code > 0) {
    return { status: httpStatusForMiniMaxCode(code), message: safeMiniMaxError(code), code: String(code) };
  }
  if (status >= 400 && status <= 599) return { status: safeSpeechStatus(status), message: "MiniMax rejected the speech request" };
  if (status < 200 || status >= 300 || code !== 0) {
    return { status: 424, message: "MiniMax returned an invalid speech response" };
  }
  return null;
}

export function convertResponse(ctx, response) {
  let body;
  try {
    body = JSON.parse(response.body);
  } catch (_) {
    const status = safeSpeechStatus(response.status);
    return { error: { status, message: "MiniMax returned an invalid JSON response" } };
  }
  const error = speechResponseError(body, response.status);
  if (error) return { error };
  const format = (ctx.state && ctx.state.format) || "mp3";
  const extra = plainObject(body.extra_info) || {};
  if (extra.audio_format !== undefined && extra.audio_format !== format) {
    return { error: { status: 424, message: "MiniMax returned an unexpected audio format" } };
  }
  const data = plainObject(body.data);
  const audio = data && data.status === 2 && hexToBase64(data.audio);
  if (!audio) return { error: { status: 424, message: "MiniMax returned no valid completed audio" } };
  return { bodyBase64: audio, contentType: mimeTypeForFormat(format) };
}

export function convertStreamEvent(ctx, input) {
  if (!input || input.done) return {};
  const raw = trimmed(input.data);
  const jsonText = raw.startsWith("data:") ? raw.slice(5).trim() : raw;
  if (!jsonText || jsonText === "[DONE]") return {};

  let body;
  try {
    body = JSON.parse(jsonText);
  } catch (_) {
    return { error: { status: 424, message: "MiniMax returned an invalid streaming chunk" } };
  }
  const error = speechResponseError(body, 200);
  if (error) return { error };
  const state = plainObject(ctx.state) || {};
  const data = plainObject(body.data);
  if (!data || (data.status !== 1 && data.status !== 2)) {
    return { error: { status: 424, message: "MiniMax returned an unknown audio stream status" } };
  }
  const audio = hexToBase64(data.audio);
  if (!audio && (data.status === 1 || data.audio)) {
    return { error: { status: 424, message: "MiniMax returned invalid streaming audio" } };
  }
  if (!state.sse) {
    if (!audio) return {};
    return { chunks: [{ bodyBase64: audio }], contentType: mimeTypeForFormat(state.format) };
  }

  const events = [];
  if (audio) events.push({ data: { type: "speech.audio.delta", audio } });
  if (data.status === 2) {
    const done = { type: "speech.audio.done" };
    const extra = plainObject(body.extra_info);
    const characters = extra && extra.usage_characters;
    if (validUsageCharacters(characters)) {
      done.usage = { input_tokens: characters, output_tokens: 0, total_tokens: characters };
    }
    events.push({ data: done });
  }
  return { events };
}
