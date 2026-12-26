import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";

interface HelpSectionProps {
  className?: string;
  showGithubIssue?: boolean;
  githubIssueUrl?: string;
  showWiki?: boolean;
  wikiUrl?: string;
  /** 追加的自定义操作按钮（渲染在 QQ 群按钮之后） */
  children?: ReactNode;
}

export function HelpSection({
  className = "",
  showGithubIssue = true,
  githubIssueUrl = "https://github.com/EndlessPixel/server/issues",
  showWiki = false,
  wikiUrl = "https://wiki.endlesspixel.cn",
  children,
}: HelpSectionProps) {
  return (
    <section className={`border-t border-foreground/10 pt-6 ${className}`}>
      <h2 className="text-sm font-semibold text-foreground">需要帮助？</h2>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground [&_a]:inline-flex [&_a]:h-auto [&_a]:items-center [&_a]:gap-1 [&_a]:bg-transparent [&_a]:p-0 [&_a]:font-normal [&_a]:text-muted-foreground [&_a]:shadow-none [&_a]:hover:text-foreground">
        {showGithubIssue && (
          <Link href={githubIssueUrl} target="_blank" rel="noopener noreferrer">
            提交 Issue <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
        <Link href="https://qm.qq.com/q/sFrax2Ilxe" target="_blank" rel="noopener noreferrer">
          加入 QQ 群 <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
        {showWiki && (
          <Link href={wikiUrl} target="_blank" rel="noopener noreferrer">
            Wiki 百科 <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
        {children}
      </div>
    </section>
  );
}

interface BackButtonProps {
  href: string;
  label?: string;
  className?: string;
}

export function BackButton({ href, label = "返回", className = "" }: BackButtonProps) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground ${className}`}
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      {label}
    </Link>
  );
}
