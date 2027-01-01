import { NextResponse, NextRequest } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  createSessionToken,
  verifySessionToken,
  SESSION_MAX_AGE,
  PROVIDER_COOKIE,
  GITHUB_INDEPENDENT_PREFIX,
  isGithubIndependentName,
} from "@/lib/session";
import { bindGithub, resolveGithub } from "@/lib/auth-backend";

const CLIENT_ID = process.env.GH_CLIENT_ID;
const CLIENT_SECRET = process.env.GH_CLIENT_SECRETS;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.endlesspixel.cn";
const REDIRECT_URI = `${SITE_URL}/api/auth/github/callback`;

const bindErrorTarget = (message: string) =>
  `/profile?tab=github&github=error&message=${encodeURIComponent(message)}`;

/**
 * GET /api/auth/github/callback
 * GitHub 回调，两种模式（模式由发起授权时的 `mode` 查询参数写入 HttpOnly cookie）：
 *
 * - `bind`：把当前 GitHub 绑定到已登录的玩家账号（必须持有玩家会话，不能是 GitHub 独立身份）。
 * - `login`（默认）：普通 GitHub 登录。先按 GitHub 用户 ID 查绑定：
 *     · 已绑定 → 签发该玩家的会话（ep_provider=github-linked），与游戏账号登录等价；
 *     · 未绑定 → 签发 GitHub 独立身份会话（会话名带 `gh:` 前缀），不能查询任何玩家数据。
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const savedState = cookieStore.get("gh_oauth_state")?.value;
  const mode = cookieStore.get("gh_oauth_mode")?.value === "bind" ? "bind" : "login";

  // 清理一次性 OAuth cookie
  const clearOauthCookies = (res: NextResponse) => {
    for (const name of ["gh_oauth_state", "gh_oauth_mode"]) {
      res.cookies.set(name, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }
  };

  const fail = (target: string) => {
    const res = NextResponse.redirect(`${SITE_URL}${target}`);
    clearOauthCookies(res);
    return res;
  };

  if (!code || !state || !savedState || state !== savedState) {
    return fail(
      mode === "bind" ? bindErrorTarget("授权校验失败，请重试") : "/login?error=github_state",
    );
  }

  if (!CLIENT_ID || !CLIENT_SECRET) {
    return fail(
      mode === "bind" ? bindErrorTarget("GitHub 登录未配置") : "/login?error=github_config",
    );
  }

  try {
    // 1. 用 code 换 access_token
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code,
        redirect_uri: REDIRECT_URI,
        state,
      }),
    });
    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    if (!accessToken) {
      return fail(
        mode === "bind" ? bindErrorTarget("GitHub 授权失败，请重试") : "/login?error=github_token",
      );
    }

    // 2. 取 GitHub 用户信息（数字 id 才是稳定标识，login 可改名）
    const userRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
        "User-Agent": "EndlessPixel-Server",
      },
    });
    const userData = await userRes.json();
    const login = userData.login as string | undefined;
    const ghId = userData.id as number | undefined;
    if (!login || !ghId) {
      return fail(
        mode === "bind"
          ? bindErrorTarget("获取 GitHub 用户信息失败，请重试")
          : "/login?error=github_user",
      );
    }
    const githubId = String(ghId);

    // 3a. 绑定模式：必须已用游戏账号登录（玩家会话），GitHub 独立身份不能绑定
    if (mode === "bind") {
      const playerName = verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
      if (!playerName || isGithubIndependentName(playerName)) {
        return fail("/login?error=github_bind_session&redirect=%2Fprofile%3Ftab%3Dgithub");
      }

      const result = await bindGithub(githubId, login, playerName);
      if (!result.ok) {
        return fail(bindErrorTarget(result.message));
      }
      return fail("/profile?tab=github&github=bound");
    }

    // 3b. 登录模式：按 GitHub 用户 ID 查绑定关系
    const resolved = await resolveGithub(githubId, login);
    const boundPlayer = resolved.ok && resolved.data.bound ? resolved.data.player_name : null;

    // 已绑定：签发该玩家的会话，后续与游戏账号登录完全等价
    if (boundPlayer) {
      const res = NextResponse.redirect(`${SITE_URL}/`);
      res.cookies.set(SESSION_COOKIE, createSessionToken(boundPlayer), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_MAX_AGE,
      });
      res.cookies.set("mc_user", encodeURIComponent(boundPlayer), {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_MAX_AGE,
      });
      res.cookies.set(PROVIDER_COOKIE, "github-linked", {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_MAX_AGE,
      });
      clearOauthCookies(res);
      return res;
    }

    // 未绑定（或绑定服务暂时不可用）：签发 GitHub 独立身份会话。
    // 会话名带 `gh:` 前缀，服务端所有玩家数据接口都会拒绝这类会话。
    const res = NextResponse.redirect(`${SITE_URL}/`);
    res.cookies.set(SESSION_COOKIE, createSessionToken(`${GITHUB_INDEPENDENT_PREFIX}${login}`), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    res.cookies.set("mc_user", encodeURIComponent(login), {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    res.cookies.set(PROVIDER_COOKIE, "github", {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    clearOauthCookies(res);
    return res;
  } catch (error) {
    console.error("GitHub 登录回调失败:", error);
    return fail(
      mode === "bind"
        ? bindErrorTarget("GitHub 绑定失败，请重试")
        : "/login?error=github_exception",
    );
  }
}
