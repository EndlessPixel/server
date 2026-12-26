/** Zulu JDK 元数据查询的共用参数与筛选逻辑（服务端代理与前端卡片共用） */

export const JAVA_OS_LABELS: Record<string, string> = {
  windows: "Windows",
  linux: "Linux",
  macos: "macOS",
};

/** 架构别名 → Azul API 的 arch / hw_bitness / abi */
export const JAVA_ARCH_MAP: Record<
  string,
  { arch: string; bits: number; abi?: string; label: string }
> = {
  x64: { arch: "x86", bits: 64, label: "x64" },
  "x86-64-bit": { arch: "x86", bits: 64, label: "x64" },
  x86: { arch: "x86", bits: 32, label: "x86" },
  "x86-32-bit": { arch: "x86", bits: 32, label: "x86" },
  arm64: { arch: "arm", bits: 64, label: "arm64" },
  "arm-64-bit": { arch: "arm", bits: 64, label: "arm64" },
  "arm32-hf": { arch: "arm", bits: 32, abi: "hf", label: "arm32-hf" },
  "arm-32-bit-hf": { arch: "arm", bits: 32, abi: "hf", label: "arm32-hf" },
  "arm32-sf": { arch: "arm", bits: 32, abi: "sf", label: "arm32-sf" },
  "arm-32-bit-sf": { arch: "arm", bits: 32, abi: "sf", label: "arm32-sf" },
  "arm-32-bit=sf": { arch: "arm", bits: 32, abi: "sf", label: "arm32-sf" },
  ppc64: { arch: "ppc", bits: 64, label: "ppc64" },
  "ppc-64-bit": { arch: "ppc", bits: 64, label: "ppc64" },
  sparc64: { arch: "sparc", bits: 64, label: "sparc64" },
  "sparc-64-bit": { arch: "sparc", bits: 64, label: "sparc64" },
};

/** 各系统优先推荐的安装包格式（与 linux-app-store 的 zulu_source.py 一致，优先 deb） */
export const JAVA_PACKAGE_PRIORITY: Record<string, string[]> = {
  windows: ["msi", "exe", "zip"],
  macos: ["dmg", "zip", "tar.gz"],
  linux: ["deb", "rpm", "tar.gz"],
};

export type ZuluPackage = {
  name?: string;
  java_version?: number[];
  archive_type?: string;
  size?: number;
  download_url?: string;
  javafx_bundled?: boolean;
  crac_supported?: boolean;
};

export const AZUL_PACKAGES_API = "https://api.azul.com/metadata/v1/zulu/packages";

/** 构造 Azul 元数据查询 URL；参数只接受白名单值，避免被当成任意 URL 转发 */
export function buildZuluQuery({
  os,
  version,
  arch,
  pkg,
}: {
  os: string;
  version: string;
  arch: string;
  pkg?: string;
}): { url: string; osKey: string; label: string; priorities: string[]; archKey?: string } {
  const osKey = JAVA_OS_LABELS[os.toLowerCase()] ? os.toLowerCase() : "windows";
  const archSpec = JAVA_ARCH_MAP[arch.toLowerCase()];
  const cleanVersion = /^\d{1,3}$/.test(version.trim()) ? version.trim() : "25";
  const packageKey = pkg?.trim().toLowerCase();

  const params = new URLSearchParams({
    java_version: cleanVersion,
    java_package_type: "jdk",
    os: osKey,
    release_status: "ga",
    availability_types: "ca",
    latest: "true",
    page_size: "100",
    include_fields: "javafx_bundled,crac_supported,size,archive_type,java_version",
  });
  if (archSpec) {
    params.set("arch", archSpec.arch);
    params.set("hw_bitness", String(archSpec.bits));
    if (archSpec.abi) params.set("abi", archSpec.abi);
  }

  return {
    url: `${AZUL_PACKAGES_API}?${params}`,
    osKey,
    label: `${JAVA_OS_LABELS[osKey]} · Java ${cleanVersion}${archSpec ? ` · ${archSpec.label}` : ""}`,
    priorities: packageKey
      ? [packageKey, ...(JAVA_PACKAGE_PRIORITY[osKey] ?? [])]
      : (JAVA_PACKAGE_PRIORITY[osKey] ?? []),
    archKey: archSpec?.label,
  };
}

/** 过滤 FX / CRaC 等非标准 JDK，按版本号降序，再按期望格式挑选 */
export function pickZuluPackage(list: ZuluPackage[], priorities: string[]): ZuluPackage | null {
  const plain = list.filter(
    (p) =>
      p.download_url && !p.javafx_bundled && !p.crac_supported && !/-(fx|crac)-/.test(p.name ?? ""),
  );
  const score = (p: ZuluPackage) => (p.java_version ?? []).reduce((acc, n) => acc * 1000 + n, 0);
  plain.sort((a, b) => score(b) - score(a));

  for (const ext of priorities) {
    const found = plain.find((p) => p.archive_type === ext);
    if (found) return found;
  }
  return plain[0] ?? null;
}
