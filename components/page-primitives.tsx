import { ReactNode } from "react";

// 页面标题组件
interface PageHeaderProps {
  title: string;
  description?: string;
  className?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, className = "", actions }: PageHeaderProps) {
  return (
    <header
      className={`mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-foreground/10 pb-6 ${className}`}
    >
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{title}</h1>
        {description && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

// 内容容器组件
interface ContentContainerProps {
  children: ReactNode;
  className?: string;
  maxWidth?: "default" | "wide" | "narrow";
}

const MAX_WIDTH: Record<NonNullable<ContentContainerProps["maxWidth"]>, string> = {
  default: "max-w-7xl",
  wide: "max-w-[1400px]",
  narrow: "max-w-4xl",
};

export function ContentContainer({
  children,
  className = "",
  maxWidth = "default",
}: ContentContainerProps) {
  return (
    <div className={`${MAX_WIDTH[maxWidth]} mx-auto px-4 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  );
}
