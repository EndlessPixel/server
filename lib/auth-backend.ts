import { createHmac } from "crypto";

/**
 * 服务端调用登录后端（AuthLoginAPI）的 GitHub 绑定接口。
 *
 * 这些接口不对外开放给浏览器：网站服务端用与后端共享的 AUTH_TOKEN_SECRET
 * 做 HMAC 签名（签名内容 "{op}|{字段...}|{ts}"，ts 为 unix 秒），
 * 后端只接受 ±120 秒内的签名请求，防止未授权绑定、解绑或枚举绑定关系。
 */

const BACKEND_BASE = (
  process.env.NEXT_PUBLIC_AUTH_API_BASE_URL || "https://login-and-data.epmc.qzz.io"
).replace(/\/+$/, "");

function getSecret(): string {
  return process.env.AUTH_TOKEN_SECRET || "";
}

function signRequest(op: string, fields: string[], ts: number): string {
  const payload = [op, ...fields, String(ts)].join("|");
  return createHmac("sha256", getSecret()).update(payload).digest("hex");
}

export type BackendResult<T> =
  { ok: true; data: T } | { ok: false; status: number; message: string };

async function postSigned<T>(
  path: string,
  op: string,
  fields: string[],
  body: Record<string, unknown>,
): Promise<BackendResult<T>> {
  if (!getSecret()) {
    console.error("[auth-backend] 未配置 AUTH_TOKEN_SECRET，无法调用 GitHub 绑定接口");
    return { ok: false, status: 500, message: "服务端登录配置缺失，请联系管理员" };
  }

  const ts = Math.floor(Date.now() / 1000);
  const payload = { ...body, ts, sig: signRequest(op, fields, ts) };

  const post = () =>
    fetch(`${BACKEND_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });

  try {
    let res = await post();
    let text = await res.text();

    // 与 /api/auth/login 一致：Cloudflare 偶发返回 404 HTML 挑战页（非 JSON），重试一次
    const isJson = () => (res.headers.get("content-type") || "").includes("application/json");
    if (res.status === 404 || !isJson()) {
      res = await post();
      text = await res.text();
    }
    if (res.status === 404 || !isJson()) {
      console.error("[auth-backend] 后端返回非业务响应:", res.status);
      return { ok: false, status: 502, message: "登录服务暂时不可用，请稍后重试" };
    }

    let data: Record<string, unknown> | null = null;
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = null;
    }

    if (!res.ok) {
      const detail = typeof data?.detail === "string" ? (data.detail as string) : "";
      return { ok: false, status: res.status, message: detail || "操作失败，请稍后重试" };
    }
    return { ok: true, data: data as T };
  } catch (err) {
    console.error("[auth-backend] 请求失败:", err instanceof Error ? err.message : String(err));
    return { ok: false, status: 502, message: "登录服务暂时不可用，请稍后重试" };
  }
}

export type GithubBindResult = {
  success: boolean;
  github_id?: string;
  github_login?: string;
  player_name?: string;
};

export type GithubResolveResult = {
  bound: boolean;
  player_name?: string;
  github_login?: string;
};

export type GithubStatusResult = {
  bound: boolean;
  github_id?: string;
  github_login?: string;
};

/** 绑定 GitHub 账号到玩家（需玩家已登录，由调用方校验）。 */
export function bindGithub(githubId: string, githubLogin: string, playerName: string) {
  return postSigned<GithubBindResult>(
    "/v1/api/auth/github/bind",
    "bind",
    [githubId, githubLogin, playerName],
    { github_id: githubId, github_login: githubLogin, player_name: playerName },
  );
}

/** 解绑当前玩家的 GitHub。 */
export function unbindGithub(playerName: string) {
  return postSigned<{ success: boolean; unbound: boolean }>(
    "/v1/api/auth/github/unbind",
    "unbind",
    [playerName],
    { player_name: playerName },
  );
}

/** 用 GitHub 用户 ID 查绑定的玩家（GitHub 登录回调使用）。 */
export function resolveGithub(githubId: string, githubLogin: string) {
  return postSigned<GithubResolveResult>("/v1/api/auth/github/resolve", "resolve", [githubId], {
    github_id: githubId,
    github_login: githubLogin,
  });
}

/** 查询某玩家当前绑定的 GitHub。 */
export function getGithubLinkStatus(playerName: string) {
  return postSigned<GithubStatusResult>("/v1/api/auth/github/status", "status", [playerName], {
    player_name: playerName,
  });
}
