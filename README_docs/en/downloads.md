# 📦 Launcher & Mod-Pack Downloads

Fast downloads for Minecraft launchers and mod-packs, with built-in GitHub file-acceleration mirrors to work around slow GitHub Releases in some regions.

---

## Page Structure

```
/downloads                        Downloads overview (6 entry cards)
├── /downloads/launcher           Launcher list
│   ├── /downloads/launcher/[launcher]            Single launcher page (generateStaticParams)
│   └── /downloads/launcher/[launcher]/issues     GitHub issues of that launcher repo
├── /downloads/modpack            EndlessPixel mod-pack (main / Real branch)
├── /downloads/modpack_app        Mod-pack download tool (APP)
├── /downloads/resource-packs     Resource pack download page
├── /downloads/custom_downloads   Custom GitHub repo download
└── https://fpce.endlesspixel.cn  FakePlayer-CE plugin site (external)
```

### The 6 Overview Entries

| Entry | Path | Description |
|-------|------|-------------|
| Minecraft Launcher | `/downloads/launcher` | Collection of third-party GitHub launchers, multiple MC versions |
| EndlessPixel Modpack | `/downloads/modpack` | Mod-pack built by the server owner: many optimization and feature mods |
| EndlessPixel Modpack APP | `/downloads/modpack_app` | Mod-pack download tool |
| Resource packs | `/downloads/resource-packs` | Achievement language pack and custom item textures |
| Custom download | `/downloads/custom_downloads` | Paste any GitHub Releases URL to generate downloads |
| FakePlayer-CE | `https://fpce.endlesspixel.cn` · `EndlesssPixel-Studio/FakePlayer-CE` | Our Minecraft plugin for fake players; the card links to its site and GitHub repo |

### Resource Pack Page

Metadata is in `lib/resource-packs.ts`, card component in `components/resource-pack-card.tsx`. The achievement language pack is hosted on the sys domain; BBE-translations and xaero-lang use GitHub Releases; none are stored in this site's static files. The Vane pack (about 75 KB) lives in `public/resource-packs/` and is served by the site; ViaBackwards Plus is an external Modrinth download. Packs with a `source` field also show a GitHub repo button; BBE and Xaero icons use `raw.githubusercontent.com` URLs with Next image optimization disabled.

| Pack | URL | Notes |
|---|---|---|
| EndlessPixel Achievement Language Pack v3.0 | `https://sys.epmc.qzz.io/public/EPALP-3.0.zip` | Chinese translations for achievements/advancements; usually auto-delivered, manual install only if it fails |
| BBE-translations v1.0.0 | `https://github.com/EndlessPixel/BBE-translations/releases/download/1.0.0/BBE-translations-1.0.0.zip` | Our unofficial translations for BetterBlockEntities in 36 languages; requires the BBE mod; repo `https://github.com/EndlessPixel/BBE-translations` |
| Xaero Simplified Chinese Language Pack v1.0.0 | `https://github.com/EndlessPixel/xaero-lang/releases/download/1.0.0/xaero-lang-1.0.0.zip` | Our Simplified Chinese translations for Xaero's Minimap, World Map, XaeroPlus, playerposition and XaeroWorldMapEarth; repo `https://github.com/EndlessPixel/xaero-lang` |
| Vane Item Textures v1.0 | `/resource-packs/VaneResourcePack-for-EndlessPixel-1.0.zip` | Custom item textures, optional, never forced by the server |
| ViaBackwards Plus v2.7.1 | `https://cdn.modrinth.com/data/v7n1ZsFg/versions/uKd900hN/ViaBackwards-Plus-v2-7.1.zip?mr_download_reason=standalone` | Item icons/hand models for older clients connecting to newer servers; community project, optional |

---

## Mirror Acceleration

Mirrors are defined centrally in `lib/mirrors.ts` and shared by all download pages.

### `MirrorConfig` Fields

```ts
export interface MirrorConfig {
  tag: string;           // display name (button label / key)
  url: string;           // mirror prefix, prepended to the original direct link
  tip: string;           // hover tooltip (title attribute)
  recommended?: boolean; // recommended items get a tinted background + ★ badge
}
```

### Built-in Mirrors (5)

| tag | url | tip | recommended |
|-----|-----|-----|-------------|
| Cloudflare | `https://gh-proxy.org/` | recommended | ✅ |
| Fastly | `https://cdn.gh-proxy.org/` | recommended | ✅ |
| Edgeone | `https://edgeone.gh-proxy.org/` | recommended | ✅ |
| Jasonzeng | `https://gh.xmly.dev/` | caution with large files | — |
| Hong Kong | `https://hk.gh-proxy.org/` | Hong Kong node | — |

Domain constant used by the footer note:

```ts
export const DEFAULT_MIRROR_DOMAINS: string[] = ["gh-proxy.org", "gh.xmly.dev"];
```

### Concatenation Rule

Mirror URLs are built by **simple prefix concatenation**:

```ts
getMirrorUrl = (host, url) => `${host}${url}`
// https://gh-proxy.org/ + https://github.com/xxx/a.jar
//   → https://gh-proxy.org/https://github.com/xxx/a.jar
```

Every file entry renders buttons for all mirrors so users can pick one; recommended ones show a ★ badge.

### Extensibility

`FileBlock`, `ReleaseCard`, `ReleaseGrid` and `InfiniteReleaseGrid` all accept optional `mirrors` and `getMirrorUrl` props with built-in defaults — **the ability to plug in custom mirrors exists, but no caller passes them today**; everything uses `DEFAULT_MIRRORS`.

The AI assistant's download card (`epbot-widgets.tsx`) uses only the first 3 mirrors:

```tsx
{DEFAULT_MIRRORS.slice(0, 3).map((m) => (
  <a href={`${m.url}${download.url}`} title={m.tip}>{m.tag}{m.recommended && "recommended"}</a>
))}
```

---

## Data Source

Download entries come from the **GitHub Releases API** (`/downloads/custom_downloads` queries dynamically based on the repo URL the user enters).

- Setting `GH_TOKEN` raises the GitHub API rate limit and avoids the unauthenticated cap (60/hour).
- Individual launcher pages use `generateStaticParams`, so entries are fetched and prerendered at build time.

---

## Edition Policy

- The server supports **Java Edition** only (including mobile Java launchers such as POjavLauncher).
- **Not supported**: Bedrock Edition and web/browser clients.
- The year-based version scheme (e.g. 1.21.x) does not change these boundaries.
