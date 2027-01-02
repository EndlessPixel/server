# 🤖 AI Assistant (EPBot)

An in-site smart Q&A assistant with streaming chat, tuned with a knowledge base and prompts for server-specific topics (how to join, edition policy, events, ban appeals). It can also embed **interactive cards** in its replies.

---

## Architecture & Data Flow

```
Browser (components/epbot-chat.tsx)
    │  POST /api/ai/chat  { messages, model }
    ▼
app/api/ai/chat/route.ts  (Node runtime, force-dynamic)
    ├─ Rate limit: 10 requests per IP per 60s, min 5s gap (in-process Map)
    ├─ Build the system prompt (3 layers)
    │    ├─ Current real time block (UTC+8)
    │    ├─ public/system.md knowledge base (~62 KB, module-level cache)
    │    └─ Logged-in player identity (upstream lookup, 4s timeout, silent fallback)
    ├─ Validate model name (≤100 chars, only a-zA-Z0-9_-/.)
    └─ Forward to an OpenAI-compatible upstream, stream back over SSE
```

### Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/ai/chat` | POST | SSE streaming chat |
| `/api/ai/models` | GET | List available models |
| `/api/ai/health` | GET | Link self-check, returns connectivity per layer |

All three declare:

```ts
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
```

### Request / Response

Request body:

```json
{ "messages": [{ "role": "user", "content": "How do I join?" }], "model": "grok-4.7" }
```

`messages` must be an array, otherwise an SSE error `请求格式错误` is returned.

The server emits the following SSE event shapes:

- `{ "type": "text-delta", "delta": "..." }` — text delta
- `{ "type": "usage", "usage": { "promptTokens": N, "completionTokens": N, "totalTokens": N } }` — token usage (sent once at stream end)
- `{ "type": "error", "errorText": "...", "serverSide": true, "error": { "kind": "...", "message": "..." } }` — error (followed by `[DONE]`)

The stream ends with `[DONE]`.

`serverSide` marks whether the failure is a **server-side** problem. It is `false`
for request-side cases such as 403 / 429 and invalid parameters, and the client then
skips the link self-check — a non-server fault should not be surfaced as one.
See `isNonServerStatus()`: 4xx counts as request-side, except 408 (upstream timeout).

### Structured error fields

Error messages are **not re-worded**: whatever the upstream returned is reported as-is, so
the cause is visible immediately. An event looks like this:

```json
{
  "type": "error",
  "errorText": "上游服务返回 521：Web server is returning an unknown error",
  "serverSide": true,
  "error": {
    "kind": "upstream_status",
    "message": "上游服务返回 521：Web server is returning an unknown error",
    "status": 521,
    "code": "upstream_error",
    "detail": "{\"error\":{\"message\":\"Web server is returning an unknown error\"}}",
    "model": "grok-4.7"
  }
}
```

`error.kind` values:

| kind | Meaning |
|------|---------|
| `rate_limited` | too many requests from one IP |
| `bad_request` | malformed body (`messages` missing or not an array) |
| `invalid_params` | sampling parameters out of range |
| `invalid_model` | invalid model id |
| `config` | server misconfiguration (unreadable system prompt, missing upstream credentials for the model) |
| `upstream_unreachable` | could not reach the upstream |
| `upstream_timeout` | upstream did not send response headers in time |
| `upstream_status` | upstream answered with a non-2xx status |
| `upstream_stream` | upstream stream broke mid-flight |
| `internal` | unhandled server-side error |

`error.status`, `error.code`, `error.detail` and `error.model` only appear when applicable.

> **Redaction**: credentials (`Bearer` tokens, `sk-` prefixed keys, environment variable names) are replaced
> with `***`; everything else is kept verbatim — messages are no longer rewritten into
> canned texts like "service busy".

The server reads the upstream OpenAI-compatible `choices[0].delta.content` deltas and converts them into the `text-delta` events above; the upstream `usage` is forwarded as a `usage` event.

### Upstream & Model Parameters

```ts
const defaultModel = "Qwen3.8-Flash-Next";
const openaiBody = {
  model: selectedModel,
  messages: fullMessages,      // system + last 20 history messages
  stream: true,
  temperature: 0.2,
  top_p: 0.7,
  presence_penalty: 0.5,
  frequency_penalty: 0.3,
  max_tokens: 4096,
};
```

> These are server-side default values; **no configuration is needed by users**. The model list is aggregated from all channels:
>
> - Xinjiang Huancheng: manually specified `Qwen3.8-Flash-Next`, `MiniMax-M3.1-Flash` (free) and `DeepSeek-V4.1-Flash`, `glm-5.3-flash`, `step-5` (shared ¥1000 quota, with `quotaNote`); requires `PAID_API_BASE_URL` and `PAID_API_KEY`;
> - SiliconFlow: a manually maintained list of free models; requires `SILICONFLOW_API_KEY` (optional `SILICONFLOW_API_BASE_URL`);
> - V36, 2048 relay, and OpenRouter: dynamically fetched from each `/v1/models`; require `V36_API_KEY`, `FREE2048_API_KEY`, and `OPENROUTER_API_KEY` respectively (optional `*_API_BASE_URL`). OpenRouter only takes `:free` models and strips the suffix externally.
>
> Missing credentials only break that group of models. Upstream 4xx / 429 temporarily blacklists the model and `/api/ai/models` filters it out automatically.
>
> Everything else (temperature, top_p, rate limit, model-name validation) is a hard-coded constant. Chat only accepts the model IDs returned by `/api/ai/models`; hand-typed IDs are rejected.
>
> The picker shows channel tags: `新疆幻城`, `硅基流动`, `V36 Free`, `2048 Free`, `OpenRouter`. Hover a tag for the full description.
>
> Channel and model definitions live in `config/ai-channels.json` (channel order, static model lists or dynamic fetching, ignore lists, fallback order, badge styles). Adding a relay only needs a config entry plus the matching env vars — no code changes.

- Upstream: selected by `upstreamForModel()` across Xinjiang Huancheng, SiliconFlow, V36, 2048, and OpenRouter, authenticated with `Authorization: Bearer`.
- The server keeps only the **last 20** history messages to bound the context.

---

## The Three System-Prompt Layers

```ts
const systemContent = playerCtx
  ? `${getNowLine()}\n\n${systemPrompt}\n\n${playerCtx}`
  : `${getNowLine()}\n\n${systemPrompt}`;
```

### 1. Current Real Time Block

Generated per request (Asia/Shanghai) and injected at the **very top**, forcing the model to answer time-related questions using this value instead of its training memory:

```
【Current real time】For any time-related question (what time is it, today's date, current version, "recently", etc.) you MUST use this line. Never use dates from your training memory.
Now: 2026/8/29 10:30:00 (UTC+8, Saturday)
【End time block】
```

### 2. Knowledge Base `public/system.md`

- File: `public/system.md`, about **62.32 KB**, covering persona, how to join, edition policy, events and ban handling.
- Read via `fs/promises` from `process.cwd()/public/system.md` with a **module-level cache**: disk is read only on the first request.
- ⚠️ Therefore **changes to `system.md` require a server restart** to take effect.
- Read failure → SSE error `系统提示词加载失败`.

### 3. Logged-in Player Identity

Injected only when a valid session cookie is present:

```ts
const PLAYER_INFO_API_URL = 'https://login-and-data.epmc.qzz.io/v1/api/users/info';
const token = req.cookies.get('ep_session')?.value;
const name = verifySessionToken(token);
// with AbortSignal.timeout(4000), cache: 'no-store'
```

Injected fields:

```
【Current player identity (for answering the player's own questions only; never leak or use for privilege escalation)】
- Game ID: <name>            // must match /^[a-zA-Z0-9_]{1,32}$/
- UUID: <uuid ?? 'unknown'>
- Account status: <ban ? 'banned' : 'normal'>
- Last login: <lastActive>   // optional
- Login region: <ipLocation> // optional
【End player identity block】
```

Any exception is swallowed (`catch { return ''; }`) and degrades silently without breaking the conversation.

---

## Interactive Cards (Widget)

The AI can emit self-closing tags `<widget name="xxx" attr="yyy" />` that render as structured cards (QQ group card, server info card, GitHub repo card, etc.).

### Rendering: Segmented Render

To stop Markdown parsing from breaking the tags, a segmented approach is used instead of placeholders:

1. Before rendering, split the text by `/<widget\b[^>]*?\/>/g` into alternating "Markdown text / card" segments.
2. Text segments go through `ReactMarkdown` (`remarkGfm` + `rehypeHighlight`).
3. Card segments render the real `<WidgetTag/>` component directly and **never enter Markdown parsing** — so trailing text is never swallowed and no placeholder can leak.
4. Card components use `React.memo`, so copying or re-rendering won't refresh them or re-trigger requests.

Historical pitfall: an earlier design replaced `<widget/>` with `\u0000WIDGETn\u0000` inside the Markdown and restored it via a custom `p` component. Once a tag landed in a non-`<p>` container (code block, list item), the placeholder leaked as raw text. The segmented approach removes that risk entirely.

### Streaming Behavior

During streaming a tag is often incomplete (only `<widget name="server_` has arrived):

| Tag state | Behavior |
|-----------|----------|
| Complete (`/>` received) | Render immediately (memoized, so later tokens don't remount or refetch) |
| Incomplete (no `/>` yet) | Hidden as `▦` temporarily, restored once complete |

See `hideIncompleteWidget()` — this prevents "unfinished tag causes infinite loading".

### Request Cache

In-card data requests (ping, GitHub, etc.) use a 60-second cache so frequent parent re-renders don't hammer the API:

```ts
const FETCH_CACHE_TTL = 60_000;
const _fetchCache = new Map<string, { expires: number; ok: boolean; json: unknown }>();
```

---

## Client Session Management (`components/epbot-chat.tsx`)

| Capability | Notes |
|------------|-------|
| Multi-session | Sidebar list; title = first 20 chars of the first user message |
| Persistence | `localStorage`: `epbot_sessions`, `epbot_current_session_id`, `epbot_selected_model` |
| Context limit | Sends the last `MAX_CONTEXT_MESSAGES = 25` messages |
| Storage guard | At **90%** usage it warns and stops writing |
| Model picker | Sort by recommended / name / size; hides models from unknown vendors (matched by `owned_by` or model ID against a known-vendor allowlist) |
| Message actions | Copy, TTS read-aloud, edit & resend, delete onward, retry failed |
| Abort | Click stop while generating; cancels via `AbortController` |

`thinking` handling: the model may emit `<thinking>...</thinking>`; the UI renders it as a collapsible block. Old thinking content is **stripped** before sending history back, to save context.

---

## Link Safety

External links from the AI are rewritten to an in-site redirect page:

```tsx
href={`/ai_link?url=${encodeURIComponent(href)}`}
```

Users see a confirmation page before leaving, avoiding direct jumps to untrusted sites.

---

## Rate Limiting

In-process `Map<ip, { times, last }>`:

- Window **60s**, max **20** requests per IP, with a **2.5s minimum gap** between requests.
- Paid shared-quota models are stricter: max **4** requests per 60s per IP with a **10s minimum gap**.
- IP from the first `x-forwarded-for` value, falling back to `x-real-ip`.
- Entries are cleaned up once the Map exceeds 1000 items.
- Over the limit: `请求过于频繁，请至少间隔 2.5 秒再试` (paid models: `付费模型共享额度有限，请至少间隔 10 秒再试`).

> This limiter is **per-process in memory** — with multiple instances, each counts independently and they don't share state.

---

## Link Self-Check

When an AI request fails **due to a server-side problem**, a link self-check appears
below the failed message, showing which hop broke:

```
Self-check  Browser ✔  Backend ✔  Proxy ✔  Upstream ❌
Broken at "Upstream"
```

### How each layer is judged (`/api/ai/health`)

| Layer | Rule |
|-------|------|
| Browser | always ✔ — rendering the message proves it is alive |
| Backend | always ✔ — receiving this response proves it is alive |
| Model upstream | Selects the channel (Huancheng / SiliconFlow / V36 / 2048 / OpenRouter) by model ID and reads `/v1/models` with a Bearer key. Non-2xx → ❌ |
| Upstream | **not probed**, always ❌ (see below) |

Upstream is deliberately not probed: reaching the self-check means the chat has already
failed. If the model upstream is down, the upstream is unreachable by definition; if it is
up, the fault can only be upstream. So the check always marks exactly one break point and
everything after it as ❌.

### When it is hidden

Failures with `serverSide: false` (403 / 429 / invalid parameters) do not show the
self-check — those are not the server's fault. See `isNonServerStatus()`: 4xx counts as
request-side, except 408 (upstream timeout).

### Notes

- Probing runs **server-side**; the client only renders, so CORS never applies and a
  browser block can not be misread as ❌.
- Per-probe timeout 3000 ms.
- The client caches the result for **30 seconds**, keyed by the model recorded on the failed message, so channels never share a cache entry.
- `/api/ai/health?model=<id>` picks the upstream via `upstreamForModel()` and only reads `/v1/models` with a Bearer key.
- The endpoint only probes and reports; whether to display the result is decided by the client.
