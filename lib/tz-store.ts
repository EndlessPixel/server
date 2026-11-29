"use client";

/**
 * 状态页时区偏移的模块级共享状态。
 *
 * 时区选择器与每张服务卡片里的时间线都要读同一个值，而页面主体是服务端组件，
 * 没法往上提 state —— 所以放一个极小的模块级 store，用 useEffect 订阅。
 * 初始值固定 0（UTC），保证 SSR 输出与首帧渲染一致；挂载后再从 localStorage 恢复。
 */

const STORAGE_KEY = "status-tz-offset";

let tzOffset = 0;
const listeners = new Set<(v: number) => void>();

export function getTzOffset(): number {
  return tzOffset;
}

export function setTzOffset(v: number): void {
  tzOffset = v;
  try {
    localStorage.setItem(STORAGE_KEY, String(v));
  } catch {
    /* 隐私模式等场景写不进去就算了，不影响本次展示 */
  }
  listeners.forEach((fn) => fn(v));
}

export function subscribeTzOffset(fn: (v: number) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** 挂载时从 localStorage 恢复上次的选择（仅客户端组件调用一次） */
export function restoreTzOffset(): void {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    if (Number.isInteger(saved) && saved >= -12 && saved <= 12) setTzOffset(saved);
  } catch {
    /* 同上，读不到就用默认 UTC */
  }
}
