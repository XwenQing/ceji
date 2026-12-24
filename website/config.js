// 侧记（Ceji）官网配置 · 公开仓库 XwenQing/ceji
// githubRepoUrl 用于全站 GitHub 跳转，githubRepoSlug 用于获取公开仓库的 Star 数量。

export const SITE_CONFIG = {
  brandName: '侧记',
  brandEn: 'Ceji',
  tagline: '把此刻，留在手边',
  subtitle: 'AI 时代的贴边个人记忆站',

  // GitHub 仓库配置（控制右上角、Hero 与底部所有 GitHub Star 跳转）
  githubRepoUrl: 'https://github.com/XwenQing/ceji',
  githubRepoSlug: 'XwenQing/ceji',
  fetchGithubStars: true,

  // 当前公开发布版本
  version: '0.3.21',
  releaseDate: '2026-12-12',

  // 安装包直链（由腾讯云 Nginx /downloads/ 托管）
  downloads: {
    mac: {
      label: 'macOS (Apple Silicon)',
      shortLabel: 'macOS',
      version: '0.3.21',
      size: '120 MB',
      osReq: 'macOS 13+ (Apple Silicon)',
      filename: 'CeJi-Memory-Station-0.3.21-mac-arm64.zip',
      url: '/downloads/CeJi-Memory-Station-0.3.21-mac-arm64.zip',
      sha256: 'd762f6bb5069d619648cb80083ea3927c4398223e269579a45deadf1e9e8fd4b',
      signedNote: 'adhoc',
      ctaLabel: '立即下载 ZIP',
      status: '现已可下',
    },
    win: {
      label: 'Windows (x64)',
      shortLabel: 'Windows',
      version: '0.3.14',
      size: '119 MB',
      osReq: 'Windows 10 / 11 (x64)',
      filename: 'CeJi-Memory-Station-0.3.14-win-x64-setup.exe',
      url: '/downloads/CeJi-Memory-Station-0.3.14-win-x64-setup.exe',
      sha256: '12f1622f2e4a89c06315c187f22c5b28f40e03c1ab77f1703cbac24e5fa1898e',
      signedNote: 'unsigned-nsis',
      ctaLabel: '立即下载 EXE 安装包',
      status: '现已可下',
    },
    android: {
      label: 'Android ARM64',
      shortLabel: 'Android',
      version: '0.1.3',
      size: '25 MB',
      filename: 'CeJi-Memory-Mobile-0.1.3-android-arm64.apk',
      url: '/downloads/CeJi-Memory-Mobile-0.1.3-android-arm64.apk',
      status: '对齐中',
    },
    extension: {
      label: 'Chrome / Edge 伴侣扩展',
      status: '公测准备中',
      guideAnchor: '#capture',
    },
  },

  cloudInvite: {
    status: '邀请内测中（10 人小圈子独立库）',
    contactHint: '本机版完全免费离线使用，无需账号',
  },

  mcpEndpoint: '127.0.0.1:4318',
  mcpToolCount: 21,
};
