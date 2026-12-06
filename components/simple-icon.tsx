"use client";

import { useState, type ElementType, type SVGProps } from "react";
import {
  Box,
  Braces,
  Clapperboard,
  Code2,
  Coffee,
  FileCode2,
  FileText,
  Film,
  Mail,
  MessageCircle,
  Palette,
  Scissors,
  Settings2,
  Triangle,
} from "lucide-react";
import { GithubIcon } from "@/components/icons";

export type FallbackName =
  | "code"
  | "palette"
  | "triangle"
  | "coffee"
  | "braces"
  | "file-code"
  | "file-text"
  | "scissors"
  | "clapperboard"
  | "film"
  | "box"
  | "mail"
  | "message"
  | "github"
  | "settings";

const FALLBACKS: Record<FallbackName, ElementType<SVGProps<SVGSVGElement>>> = {
  code: Code2,
  palette: Palette,
  triangle: Triangle,
  coffee: Coffee,
  braces: Braces,
  "file-code": FileCode2,
  "file-text": FileText,
  scissors: Scissors,
  clapperboard: Clapperboard,
  film: Film,
  box: Box,
  mail: Mail,
  message: MessageCircle,
  github: GithubIcon,
  settings: Settings2,
};

export function SimpleIcon({
  slug,
  color,
  fallback,
  size = 14,
  className,
}: {
  slug?: string;
  color?: string;
  fallback: FallbackName;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const Fallback = FALLBACKS[fallback];

  if (!slug || failed) {
    return <Fallback width={size} height={size} className={className} aria-hidden="true" />;
  }

  return (
    <img
      src={`https://cdn.simpleicons.org/${slug}${color ? `/${color}` : ""}`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
