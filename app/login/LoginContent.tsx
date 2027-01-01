"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Eye, EyeOff } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

/** 左侧品牌区展示的登录后可用功能（均为站内真实功能）。 */
const FEATURES = [
  { title: "个人游戏数据", desc: "查看背包、末影箱、成就进度与游玩统计。" },
  { title: "EPBot AI 助手", desc: "查服务器状态、模组版本、Java 下载与游戏攻略。" },
  { title: "皮肤 3D 预览", desc: "输入角色名即可预览正版与 LittleSkin 皮肤。" },
  { title: "玩家社区", desc: "浏览玩家图册、服务器实况与更新日志。" },
];

/** 表单输入框统一样式：柔和描边 + hover/focus 反馈。 */
const INPUT_CLASS =
  "w-full rounded-xl border bg-card px-4 py-2.5 text-foreground transition-all duration-200 placeholder:text-muted-foreground/50 hover:border-foreground/20 focus:border-primary/50 focus:ring-4 focus:ring-primary/10 focus:outline-none";

/** 错误态描边（由条件类控制，避免 aria 变体工具类优先级不确定）。 */
const INPUT_INVALID_CLASS = "border-destructive/40 ring-4 ring-destructive/10";

/**
 * 登录后端的直接入口（浏览器直连）。
 *
 * 不走本站代理的原因：服务端发出的请求不带浏览器特征，
 * 会被后端前面的 Cloudflare 当成机器人拦掉（返回挑战页），而且拦不拦是概率性的。
 * 浏览器直连没有这个问题。
 *
 * 前提（缺一不可）：后端已开放 CORS、接口路径与 `main.py` 一致。
 */
export default function LoginContent() {
  const [loginMode, setLoginMode] = useState<"username" | "email">("username");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [captchaInput, setCaptchaInput] = useState("");
  // 时间戳作查询参数，强制浏览器重新拉一张（同 URL 可能命中缓存）
  const [captchaSeed, setCaptchaSeed] = useState(0);
  const refreshCaptcha = () => {
    setCaptchaSeed(Date.now());
    setCaptchaInput("");
  };
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const timer = setTimeout(() => setShowForm(true), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const redirect = searchParams.get("redirect");
    const provider = document.cookie
      .split("; ")
      .find((c) => c.startsWith("ep_provider="))
      ?.split("=")[1];
    if (provider === "github" || provider === "github-linked") {
      router.push(redirect || "/");
      return;
    }
    const ghErr = searchParams.get("error");
    if (ghErr === "github_bind_session") {
      setError("请先用游戏账号登录，再在个人中心绑定 GitHub");
    } else if (ghErr?.startsWith("github_")) {
      setError("GitHub 登录失败，请重试或使用用户名密码登录");
    }
  }, [router, searchParams]);

  function setCookie(name: string, value: string, days = 7) {
    if (typeof window === "undefined") return;
    const date = new Date();
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
    const expires = `expires=${date.toUTCString()}`;
    const encodedValue = encodeURIComponent(value);
    const secure = window.location.protocol === "https:" ? "Secure;" : "";
    document.cookie = `${name}=${encodedValue}; ${expires}; path=/; SameSite=Lax; ${secure}`;
  }

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    const loginId = loginMode === "email" ? email.trim() : username.trim();

    if (!loginId) {
      setError(loginMode === "email" ? "请输入邮箱地址" : "请输入用户名");
      return;
    }

    if (loginMode === "username") {
      if (!/^[a-zA-Z0-9_-]{3,16}$/.test(loginId)) {
        setError("用户名应为字母、数字、下划线或连字符，长度 3-16 位");
        return;
      }
    } else {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(loginId)) {
        setError("请输入有效的邮箱地址");
        return;
      }
    }

    if (!password.trim() || password.length < 6) {
      setError("密码长度不能少于 6 位");
      return;
    }
    if (captchaInput.trim().length !== 4) {
      setError("请输入图中 4 位验证码");
      return;
    }
    if (!agreeTerms) {
      setError("请阅读并同意用户协议与隐私政策");
      return;
    }

    setError("");
    setLoading(true);
    // 验证码是一次性的：只要这次的登录没成功，结束后就换一张新的
    let loggedIn = false;

    try {
      // ① 校验密码，统一走本站转发。
      // 浏览器直连后端偶尔会撞上 Cloudflare 风控，返回 404 HTML 挑战页
      // （实测 5 次里有 1 次），表现为登录随机失败。本站转发会剥离
      // Origin / Referer / UA 等浏览器特征，后端不会触发该风控。
      const loginEndpoint = "/api/auth/login";

      const authRes = await fetch(loginEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: loginId, password }),
      });

      if (authRes.status === 429) {
        const retryAfter = authRes.headers.get("retry-after");
        const waitText = retryAfter ? `请 ${retryAfter} 秒后再试` : `请稍后再试`;
        setError(`尝试过于频繁，账号已被临时锁定或限流，${waitText}`);
        return;
      }

      if (!authRes.ok) {
        const contentType = authRes.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const d = await authRes.json().catch(() => null);
          setError(d?.message || d?.detail || "登录失败，请稍后重试");
        } else {
          // Cloudflare 挑战页 / 网关错误页：不把原文丢给用户
          setError("登录服务暂时不可用，请稍后重试");
        }
        return;
      }

      const authData = await authRes.json().catch(() => null);
      if (!authData || authData.success !== true) {
        setError(authData?.message || authData?.detail || "用户名或密码错误");
        return;
      }

      // ② 用后端签发的短期 token + 验证码换取正式会话。
      // ep_session 是 HttpOnly + 服务端签名，只能由本站接口下发，浏览器伪造不了。
      const sessionRes = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: authData.token,
          captcha: captchaInput.trim().toUpperCase(),
        }),
      });
      const sessionData = await sessionRes.json().catch(() => null);

      if (!sessionRes.ok || sessionData?.success !== true) {
        setError(sessionData?.message || "登录失败，请重试");
        return;
      }

      const userName =
        sessionData.name && /^[a-zA-Z0-9_-]{3,16}$/.test(sessionData.name)
          ? sessionData.name
          : loginMode === "username"
            ? loginId
            : "";
      if (userName) setCookie("mc_user", userName);
      loggedIn = true;
      const redirect = searchParams.get("redirect") || "/";
      router.push(redirect);
      router.refresh();
    } catch (err) {
      console.error("登录错误:", err);
      setError("网络请求失败，请稍后重试");
    } finally {
      setLoading(false);
      if (!loggedIn) refreshCaptcha();
    }
  };

  return (
    <div className="relative flex min-h-screen bg-background">
      {/* 桌面端左侧品牌展示区（移动端隐藏） */}
      <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden border-r border-foreground/10 bg-gradient-to-br from-primary/[0.08] via-background to-secondary/80 p-10 lg:flex xl:p-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-primary/[0.06] blur-3xl"
        />

        <Link
          href="/"
          className="relative z-10 inline-flex w-fit items-center transition-opacity hover:opacity-80"
        >
          <BrandLogo>
            <span className="text-lg font-bold tracking-tight">无尽像素</span>
          </BrandLogo>
        </Link>

        <div className="relative z-10 max-w-md">
          <h2 className="text-3xl font-bold tracking-tight xl:text-4xl">欢迎回到无尽像素</h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            登录你的账号，继续你的 Minecraft 旅程。
          </p>
          <ul className="mt-8 space-y-5">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="flex gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                  <Check className="h-3 w-3" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">{feature.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {feature.desc}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 font-mono text-[11px] text-muted-foreground/80">
          mc.endlesspixel.cn · Java 1.7.2–26.4 · 免费公益服
        </p>
      </aside>

      {/* 右侧表单区 */}
      <main className="relative flex min-h-screen w-full flex-col lg:w-[54%]">
        <div className="flex items-center justify-end px-6 py-5 sm:px-10">
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
            返回首页
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-8">
          <div
            className={`w-full max-w-sm transition-all duration-700 ${
              showForm ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
            }`}
          >
            <div className="mb-8">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                登录 EndlessPixel
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                使用游戏账号登录，查看个人数据并使用 EPBot。
              </p>
            </div>

            {/* GitHub OAuth 入口是 API 重定向路由（不是页面），必须整页跳转；
                用 next/link 的客户端导航反而会中断 OAuth 流程，这里保留原生 <a>。 */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/api/auth/github"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-foreground/10 bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-all duration-200 hover:border-foreground/20 hover:bg-secondary active:scale-[0.99]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-[18px] w-[18px]"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 2.9-.39c.98 0 1.97.13 2.9.39 2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.66.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
              </svg>
              使用 GitHub 登录
            </a>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              已绑定玩家账号的 GitHub 可直接登录；未绑定的为独立身份，无法查询游戏资料
            </p>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-foreground/10" />
              <span className="text-xs text-muted-foreground">或使用账号密码</span>
              <div className="h-px flex-1 bg-foreground/10" />
            </div>

            <div className="relative mb-5 flex rounded-xl bg-secondary p-1">
              <span
                aria-hidden
                className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-card shadow-sm transition-transform duration-300 ease-out ${
                  loginMode === "email" ? "translate-x-full" : "translate-x-0"
                }`}
              />
              <button
                type="button"
                onClick={() => {
                  setLoginMode("username");
                  setEmail("");
                  setError("");
                }}
                className={`relative z-10 flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                  loginMode === "username"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                用户名
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode("email");
                  setUsername("");
                  setError("");
                }}
                className={`relative z-10 flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                  loginMode === "email"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                邮箱
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <AnimatePresence initial={false}>
                {error && (
                  <motion.div
                    key="login-error"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
                    role="alert"
                  >
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              {loginMode === "username" ? (
                <div className="space-y-2">
                  <label htmlFor="username" className="block text-sm font-medium text-foreground">
                    用户名
                  </label>
                  <input
                    type="text"
                    id="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError("");
                    }}
                    className={`${INPUT_CLASS} ${error ? INPUT_INVALID_CLASS : "border-foreground/10"}`}
                    placeholder="输入用户名（3-16位）"
                    autoComplete="username"
                    disabled={loading}
                    maxLength={16}
                    aria-invalid={error ? "true" : "false"}
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label htmlFor="email" className="block text-sm font-medium text-foreground">
                    邮箱
                  </label>
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError("");
                    }}
                    className={`${INPUT_CLASS} ${error ? INPUT_INVALID_CLASS : "border-foreground/10"}`}
                    placeholder="输入邮箱地址"
                    autoComplete="email"
                    disabled={loading}
                    maxLength={254}
                    aria-invalid={error ? "true" : "false"}
                  />
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="password" className="block text-sm font-medium text-foreground">
                  密码
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError("");
                    }}
                    className={`${INPUT_CLASS} pr-11 ${error ? INPUT_INVALID_CLASS : "border-foreground/10"}`}
                    placeholder="输入密码（至少6位）"
                    autoComplete="current-password"
                    disabled={loading}
                    minLength={6}
                    aria-invalid={error ? "true" : "false"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "隐藏密码" : "显示密码"}
                    className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="captcha" className="block text-sm font-medium text-foreground">
                  验证码
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    id="captcha"
                    value={captchaInput}
                    onChange={(e) => {
                      setCaptchaInput(e.target.value.toUpperCase());
                      if (error) setError("");
                    }}
                    className={`${INPUT_CLASS} tracking-widest uppercase placeholder:tracking-normal ${error ? INPUT_INVALID_CLASS : "border-foreground/10"}`}
                    placeholder="输入图中 4 位字符"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    disabled={loading}
                    maxLength={4}
                    aria-invalid={error ? "true" : "false"}
                  />
                  <img
                    src={`/api/auth/captcha?t=${captchaSeed}`}
                    alt="验证码，点击可刷新"
                    title="看不清？点击刷新"
                    width={120}
                    height={40}
                    onClick={refreshCaptcha}
                    className="h-10 w-30 shrink-0 cursor-pointer rounded-lg border border-foreground/10 bg-card object-contain transition-all duration-200 hover:border-foreground/25 hover:opacity-85 active:scale-95"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-1">
                <input
                  type="checkbox"
                  id="agreeTerms"
                  checked={agreeTerms}
                  onChange={(e) => {
                    setAgreeTerms(e.target.checked);
                    if (error) setError("");
                  }}
                  className="mt-0.5 h-4 w-4 rounded accent-primary focus:ring-2 focus:ring-ring/30"
                  disabled={loading}
                />
                <label htmlFor="agreeTerms" className="text-sm text-muted-foreground select-none">
                  我已阅读并同意
                  <Link
                    href="/terms"
                    target="_blank"
                    className="mx-1 font-medium text-foreground hover:underline"
                  >
                    《用户协议》
                  </Link>
                  与
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="mx-1 font-medium text-foreground hover:underline"
                  >
                    《隐私政策》
                  </Link>
                </label>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                为保障账号与数据安全，暂不支持网页直接注册。请先加入服务器，再使用注册指令完成创建。
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-foreground px-4 py-2.5 font-medium text-background shadow-sm transition-all duration-200 hover:bg-foreground/90 focus:ring-2 focus:ring-ring/30 focus:ring-offset-2 focus:outline-none active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
                aria-busy={loading}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="mr-2 h-4 w-4 animate-spin"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeDasharray="30 10"
                      />
                    </svg>
                    正在登录中...
                  </span>
                ) : (
                  "立即登录"
                )}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
