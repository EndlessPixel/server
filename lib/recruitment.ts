/** 加入我们页面的数据源。内容来自管理组提供的招募说明，页面只做排版与图标化。 */

export type TechKey =
  | "html5"
  | "css"
  | "javascript"
  | "typescript"
  | "vuedotjs"
  | "sass"
  | "openjdk"
  | "json"
  | "yaml"
  | "properties"
  | "markdown";

export type RecruitmentRole = {
  id: string;
  title: string;
  icon: "code" | "server" | "ai" | "media";
  tech?: TechKey[];
  sections: { title: string; items: string[] }[];
};

/** 有 slug 走 Simple Icons；没有 slug 的用 lucide 兜底。 */
export const RECRUITMENT_TECH: Record<
  TechKey,
  {
    label: string;
    slug?: string;
    color?: string;
    fallback?:
      | "code"
      | "palette"
      | "triangle"
      | "coffee"
      | "braces"
      | "file-code"
      | "file-text"
      | "settings";
  }
> = {
  html5: { label: "HTML", slug: "html5", color: "E34F26", fallback: "code" },
  css: { label: "CSS", slug: "css", color: "1572B6", fallback: "palette" },
  javascript: { label: "JavaScript", slug: "javascript", color: "F7DF1E", fallback: "code" },
  typescript: { label: "TypeScript", slug: "typescript", color: "3178C6", fallback: "braces" },
  vuedotjs: { label: "Vue", slug: "vuedotjs", color: "4FC08D", fallback: "triangle" },
  sass: { label: "SCSS", slug: "sass", color: "CD6799", fallback: "palette" },
  openjdk: { label: "Java", slug: "openjdk", color: "5381A7", fallback: "coffee" },
  json: { label: "JSON", slug: "json", color: "292929", fallback: "braces" },
  yaml: { label: "YAML", slug: "yaml", color: "CB171E", fallback: "file-code" },
  properties: { label: "PROPERTIES", fallback: "settings" },
  markdown: { label: "Markdown", slug: "markdown", color: "083FA1", fallback: "file-text" },
};

export const RECRUITMENT_NOTICE = {
  volunteer:
    "本组织所有岗位均为公益志愿性质，无任何薪资报酬。参与工作产生的全部个人支出（包括但不限于 AI Token 费用、电费、测试服务器开销、素材费用、软件订阅等）均由个人自行承担。",
  fees: "本组织不向成员收取任何费用，也无任何罚款制度。",
  ownership:
    "本组织所有开源项目最终归属与官方认证，以 GitHub 账号：EndlessPixel、GitHub 组织：EndlessPixel-Studio 为准。",
} as const;

export const RECRUITMENT_GENERAL_REQUIREMENTS = [
  "认同本项目理念，确认接手的任务尽量有始有终；如果打算淡出或退出，提前说一声，方便交接，不留下断档。",
  "友善交流，理性讨论；遇到分歧优先沟通，不引战、不攻击、不传播违规内容。",
  "因学业、工作等原因暂时没空，说一声即可暂休；长时间完全失联且没有说明时，岗位可能会调整为待认领状态。",
  "产出内容默认按项目约定的开源协议提交；提交前顺手确认没有侵权、违规、涉密或未授权素材。",
  "拿不准的事先问一句，重要改动建议先在群里或 Issue 里同步一下，不急着独断。",
] as const;

export const RECRUITMENT_ROLES: RecruitmentRole[] = [
  {
    id: "open-source",
    title: "开源项目协作者",
    icon: "code",
    tech: ["html5", "css", "javascript", "typescript", "vuedotjs", "sass", "openjdk"],
    sections: [
      {
        title: "技术要求",
        items: [
          "熟练掌握或正在学习以下任意一项 / 多项技术：HTML、CSS、JavaScript、TypeScript、Vue、SCSS、Java，可根据自身能力参与对应开发工作。",
        ],
      },
      {
        title: "协作节奏",
        items: [
          "无固定工作时间，项目 Issues 看到了尽量及时回应；建议每周保持大约 10 个有效 Commits 的节奏，忙的时候提前说一声就行，不要求补齐。",
        ],
      },
      {
        title: "工具使用",
        items: [
          "允许使用各类 AI 编码工具、AI IDE 辅助开发，也可以让 AI 完成大部分基础工作；提交前请自己过一遍，保证能跑、代码能看懂，别直接丢未经检查的内容。",
        ],
      },
      {
        title: "基础能力",
        items: [
          "掌握基础 Git 使用方式（命令行 / 图形化工具均可），拥有至少一个可正常使用的 GitHub 账号；了解基础 Pull Request 提交流程。",
        ],
      },
      {
        title: "补充说明",
        items: [
          "提交代码尽量遵循项目现有代码风格；改动较大时优先新建分支；能够看懂简单的项目文档，愿意配合其他协作者联调。",
        ],
      },
    ],
  },
  {
    id: "server-maintainer",
    title: "服务器维护者",
    icon: "server",
    tech: ["json", "yaml", "properties"],
    sections: [
      {
        title: "问题响应",
        items: [
          "无固定工作时间，看到玩家反馈的 BUG 或异常问题尽量及时回应，能复现就先复现、能修就先修；处理不了的问题，把日志和现象整理好发到开发维护组，重大故障别藏着或放着不管。",
        ],
      },
      {
        title: "会议协作",
        items: ["内部会议通知看到了尽量参加；来不了提前说一声，会后看一下纪要，跟上结论就行。"],
      },
      {
        title: "补充说明",
        items: [
          "养成记录习惯，故障、修复方案留存简单文档；操作服务器时谨慎操作，重要改动做好备份；发现潜在安全隐患及时上报，不私自改动核心线上服务。",
        ],
      },
    ],
  },
  {
    id: "ai-knowledge",
    title: "AI 知识维护者",
    icon: "ai",
    tech: ["markdown", "json"],
    sections: [
      {
        title: "协作节奏",
        items: [
          "无固定工作时间，不需要全天候在线。知识库内容尽量及时更新，别长期放着不管；单个更新任务尽量在 3 天内完成，来不及提前说一声就好。",
        ],
      },
      {
        title: "工具使用",
        items: [
          "可以使用各类 AI 工具、AI IDE 做文本整理、校对和知识库更新，大部分基础工作交给 AI 也没问题；入库前请人工看一遍，尽量别把幻觉、错字或事实错误写进去。",
        ],
      },
      {
        title: "基础能力",
        items: [
          "掌握基础 Git 使用方式（命令行 / 图形化工具均可），拥有至少一个可正常使用的 GitHub 账号，能够提交文本修改。",
        ],
      },
      {
        title: "补充说明",
        items: [
          "熟悉 Markdown 优先；新增条目按现有格式来；来源存疑的内容先标记出来，确认后再入库。",
        ],
      },
    ],
  },
  {
    id: "media",
    title: "宣传部成员",
    icon: "media",
    sections: [
      {
        title: "技能期待",
        items: [
          "熟悉剪映、必剪、PR、Blender 等视频剪辑、建模、视觉制作工具中的一两个，能独立完成视频剪辑、图文排版和简单视觉素材制作就很好。",
        ],
      },
      {
        title: "工作内容",
        items: [
          "负责项目宣传、素材剪辑、内容包装和动态整理；熟悉发文流程，能在指定平台发布图文或短视频，排期确定后尽量按时交付。",
        ],
      },
      {
        title: "工作时间",
        items: [
          "无固定工作时间，任务说好后按约定周期交付；版本和活动节点前后能优先配合一下就更好。",
        ],
      },
      {
        title: "补充说明",
        items: [
          "素材尽量用可授权来源，别带版权风险；愿意参考往期风格，保持账号调性统一；顺手收集评论反馈给团队就行。暂时不会也没关系，学习能力强、有审美基础也可以聊聊。",
        ],
      },
    ],
  },
];

export type RecruitmentMediaTool = {
  label: string;
  slug?: string;
  color?: string;
  fallback?: "scissors" | "clapperboard" | "film" | "box";
};

export const RECRUITMENT_MEDIA_TOOLS: RecruitmentMediaTool[] = [
  { label: "剪映", fallback: "scissors" },
  { label: "必剪", fallback: "clapperboard" },
  { label: "PR", fallback: "film" },
  { label: "Blender", slug: "blender", color: "E87D0D", fallback: "box" },
];

export const RECRUITMENT_REPOS = [
  {
    id: "server",
    fullName: "EndlessPixel/server",
    label: "官网源码",
    description: "官网、AI 客服与状态页等站点代码",
  },
  {
    id: "modpack",
    fullName: "EndlessPixel/EndlessPixel-Modpack",
    label: "整合包",
    description: "官方整合包版本与发布附件",
  },
  {
    id: "wiki",
    fullName: "EndlessPixel/EndlessPixel-Wiki",
    label: "Wiki 文档",
    description: "游戏玩法、官网指南与开发者文档",
  },
  {
    id: "pcl2-home",
    fullName: "EndlessPixel/EndlessPixel-PCL2-Homepage",
    label: "PCL2 首页",
    description: "PCL2 定制首页与服务器更新日志",
  },
] as const;
