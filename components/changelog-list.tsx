"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChangelogEntry } from "@/lib/changelog";

type Group = {
  month: string;
  label: string;
  entries: ChangelogEntry[];
};

function groupByMonth(entries: ChangelogEntry[]): Group[] {
  const groups = new Map<string, ChangelogEntry[]>();
  for (const entry of entries) {
    const month = entry.date.slice(0, 7);
    const list = groups.get(month) ?? [];
    list.push(entry);
    groups.set(month, list);
  }
  return Array.from(groups, ([month, list]) => ({
    month,
    label: `${month.slice(0, 4)}年${Number(month.slice(5))}月`,
    entries: list,
  }));
}

export function ChangelogList({ entries }: { entries: ChangelogEntry[] }) {
  const groups = groupByMonth(entries);
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const latest = groups[0]?.month;
    return new Set(latest ? [latest] : []);
  });
  const allExpanded = expanded.size === groups.length;

  const toggle = (month: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(month)) next.delete(month);
      else next.add(month);
      return next;
    });
  };

  const toggleAll = () => {
    setExpanded(allExpanded ? new Set() : new Set(groups.map((group) => group.month)));
  };

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={toggleAll}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          {allExpanded ? "全部收起" : "全部展开"}
        </button>
      </div>

      {groups.map((group) => {
        const isOpen = expanded.has(group.month);
        return (
          <section key={group.month} className="border-t border-foreground/10 first:border-t-0">
            <button
              type="button"
              onClick={() => toggle(group.month)}
              aria-expanded={isOpen}
              aria-controls={`changelog-${group.month}`}
              className="flex w-full items-center justify-between py-4 text-left"
            >
              <span className="flex items-baseline gap-3">
                <span className="text-lg font-semibold text-foreground">{group.label}</span>
                <span className="text-xs text-muted-foreground">{group.entries.length} 次更新</span>
              </span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                  isOpen && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>

            {isOpen && (
              <ul
                id={`changelog-${group.month}`}
                className="divide-y divide-foreground/10 border-t border-foreground/10"
              >
                {group.entries.map((entry) => (
                  <li key={entry.date} className="grid gap-2 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
                    <span className="font-mono text-xs text-muted-foreground">{entry.date}</span>
                    <ul className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
                      {entry.lines.map((line) => (
                        <li key={line} className="flex gap-2">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-foreground/50" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
