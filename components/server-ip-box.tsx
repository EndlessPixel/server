"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Server } from "lucide-react";
import { cn } from "@/lib/utils";

const SERVER_IPS = ["epmc.top", "mc.endlesspixel.cn", "epmc.qzz.io", "epmc.cc.cd"];
const ROTATE_MS = 3000;

export default function ServerIpBox({ className }: { className?: string }) {
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % SERVER_IPS.length), ROTATE_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    [],
  );

  const ip = SERVER_IPS[index];

  const copy = () => {
    navigator.clipboard.writeText(ip);
    setCopied(true);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={cn("flex flex-col items-center gap-2.5", className)}>
      <button
        type="button"
        onClick={copy}
        aria-label={`复制加入地址 ${ip}`}
        className="group inline-flex items-center gap-4 rounded-xl bg-secondary px-6 py-3.5 transition-colors hover:bg-secondary/70"
      >
        <Server className="h-5 w-5 text-muted-foreground transition-colors group-hover:text-foreground" />

        <span className="text-base font-medium text-foreground">
          加入地址：
          <span key={ip} className="inline-block animate-in duration-300 fade-in-0">
            {ip}
          </span>
        </span>

        <span className="ml-auto rounded-lg bg-secondary/80 p-1.5 transition-colors group-hover:bg-foreground/10">
          {copied ? (
            <Check className="h-4 w-4 text-foreground" />
          ) : (
            <Copy className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground" />
          )}
        </span>
      </button>

      <div className="flex items-center gap-1.5" role="tablist" aria-label="切换加入地址">
        {SERVER_IPS.map((addr, i) => (
          <button
            key={addr}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={addr}
            onClick={() => {
              setIndex(i);
              setCopied(false);
            }}
            className={`h-1.5 rounded-full transition-all ${
              i === index ? "w-5 bg-primary" : "w-1.5 bg-foreground/20 hover:bg-foreground/40"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
