"use client";

import { Badge } from "@/components/ui/badge";
import { FileText, Scale } from "lucide-react";

const LICENSE_INFO = {
  title: "开源许可证",
  description: "本项目采用 GNU Affero General Public License v3.0 开放源代码",
  type: "AGPL-3.0",
  officialUrl: "https://www.gnu.org/licenses/agpl-3.0",
  repoUrl: "https://github.com/EndlessPixel/server/blob/main/LICENSE",
};

const LICENSE_CATEGORIES = [
  { title: "权限", items: ["商业使用", "修改", "分发", "专利使用", "私人使用"] },
  { title: "限制", items: ["责任限制", "无担保"] },
  {
    title: "条件",
    items: ["保留版权与许可证", "状态变更需标注", "网络服务=分发", "源码必须同许可证"],
  },
];

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const SECTION_TITLE = "mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl";

export function LicenseSection() {
  return (
    <section className="mt-16">
      <p className={SECTION_LABEL}>05 / License</p>
      <h2 className={SECTION_TITLE}>{LICENSE_INFO.title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{LICENSE_INFO.description}</p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Badge variant="secondary">{LICENSE_INFO.type}</Badge>
        <a
          href={LICENSE_INFO.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-foreground/80 hover:text-foreground"
        >
          <Scale className="h-3.5 w-3.5" /> 官方文本
        </a>
        <a
          href={LICENSE_INFO.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-foreground/80 hover:text-foreground"
        >
          <FileText className="h-3.5 w-3.5" /> 源码文件
        </a>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-3">
        {LICENSE_CATEGORIES.map((category) => (
          <div key={category.title} className="border-t border-foreground/10 pt-4">
            <h3 className="text-sm font-semibold text-foreground">{category.title}</h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-muted-foreground">
              {category.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="mt-8 rounded-xl border border-foreground/10 bg-secondary/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        引用或修改本项目时，请保留版权头、许可证文件及相同许可证开源。
      </p>
    </section>
  );
}
