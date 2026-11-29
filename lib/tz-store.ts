"use client";

import { isValidTzOffset } from "@/lib/status-history";

/**
 * 状态页时区偏移的模块级共享状态。
 *
 * 时区选择器与每张服务卡片里的时间线都要读同一个值，而页面主体是服务端组件，
 * 没法往上提 state —— 所以放一个极小的模块级 store，用 useEffect 订阅。
 * 初始值固定 0（UTC），保证 SSR 输出与首帧渲染一致；挂载后再按浏览器时区
 * 或 localStorage 里用户显式选过的值更新。
 */

const STORAGE_KEY = "status-tz-offset";

let tzOffset = 0;
const listeners = new Set<(v: number) => void>();

export function getTzOffset(): number {
  return tzOffset;
}

function publish(v: number): void {
  tzOffset = v;
  listeners.forEach((fn) => fn(v));
}

/** 用户手动选择：写 localStorage，下次访问沿用 */
export function setTzOffset(v: number): void {
  if (!isValidTzOffset(v)) return;
  publish(v);
  try {
    localStorage.setItem(STORAGE_KEY, String(v));
  } catch {
    /* 隐私模式等场景写不进去就算了，不影响本次展示 */
  }
}

/** 浏览器当前时区：getTimezoneOffset() 返回「本地比 UTC 晚多少分钟」 */
export function detectTzOffset(): number {
  const minutes = -new Date().getTimezoneOffset();
  // 只支持 30 分钟粒度的偏移；超出范围按边界处理
  return Math.min(12, Math.max(-12, Math.round(minutes / 30) / 2));
}

export function subscribeTzOffset(fn: (v: number) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * 挂载时恢复偏好：显式选过的优先；没选过就按浏览器时区自动识别。
 *
 * 自动识别的结果**不写 localStorage** —— 用户换设备/换时区后仍能自动跟上，
 * 只有真正手动选过的值才算偏好。
 */
export function restoreTzOffset(): void {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const value = Number(saved);
      if (isValidTzOffset(value)) {
        publish(value);
        return;
      }
    }
  } catch {
    /* 读不到存储就退回自动识别 */
  }
  publish(detectTzOffset());
}
