import { NextResponse, NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken, isGithubIndependentName } from "@/lib/session";
import { getGithubLinkStatus, unbindGithub } from "@/lib/auth-backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 取当前玩家会话；未登录或 GitHub 独立身份时返回对应错误响应。 */
function currentPlayer(request: NextRequest): { name?: string; error?: NextResponse } {
  const name = verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!name) {
    return { error: NextResponse.json({ error: "未登录或登录已失效" }, { status: 401 }) };
  }
  if (isGithubIndependentName(name)) {
    return {
      error: NextResponse.json(
        { error: "github_independent", message: "GitHub 独立身份未绑定玩家账号" },
        { status: 403 },
      ),
    };
  }
  return { name };
}

/** 查询当前玩家绑定的 GitHub。 */
export async function GET(request: NextRequest) {
  const { name, error } = currentPlayer(request);
  if (error || !name) return error;

  const result = await getGithubLinkStatus(name);
  if (!result.ok) {
    return NextResponse.json(
      { error: "upstream_error", message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({
    bound: result.data.bound,
    github_login: result.data.github_login ?? null,
  });
}

/** 解绑当前玩家的 GitHub。 */
export async function DELETE(request: NextRequest) {
  const { name, error } = currentPlayer(request);
  if (error || !name) return error;

  const result = await unbindGithub(name);
  if (!result.ok) {
    return NextResponse.json(
      { error: "upstream_error", message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json({ success: true, unbound: result.data.unbound });
}
