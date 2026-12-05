"use client";

import { useState } from "react";
import { ChevronDown, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={toggleAll}>
          {allExpanded ? "全部收起" : "全部展开"}
        </Button>
      </div>

      {groups.map((group) => {
        const isOpen = expanded.has(group.month);
        return (
          <section key={group.month} className="space-y-3">
            <button
              type="button"
              onClick={() => toggle(group.month)}
              aria-expanded={isOpen}
              aria-controls={`changelog-${group.month}`}
              className="flex w-full items-center justify-between rounded-xl border border-foreground/10 bg-card px-6 py-4 text-left transition-colors hover:bg-secondary/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <span className="flex items-center gap-3">
                <span className="text-lg font-semibold text-foreground">{group.label}</span>
                <Badge variant="secondary">{group.entries.length} 次更新</Badge>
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
              <div id={`changelog-${group.month}`} className="space-y-3">
                {group.entries.map((entry) => (
                  <Card key={entry.date} className="border border-foreground/10">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <History className="h-4 w-4 text-muted-foreground" />
                        {entry.date}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pb-5">
                      <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                        {entry.lines.map((line) => (
                          <li key={line} className="flex gap-2">
                            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-foreground/50" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
