import { SITE_CONFIG } from './config.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val === null || val === undefined || val === false) continue;
    if (key === 'className') node.className = val;
    else if (key === 'dataset') Object.assign(node.dataset, val);
    else if (key.startsWith('on') && typeof val === 'function') node.addEventListener(key.slice(2).toLowerCase(), val);
    else node.setAttribute(key, String(val));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function svgEl(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val === null || val === undefined) continue;
    node.setAttribute(key, String(val));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    area.remove();
    return ok;
  }
}

function flashCopied(btn, originalLabel, copiedLabel = '已复制') {
  btn.textContent = copiedLabel;
  btn.classList.add('copied');
  return window.setTimeout(() => {
    btn.textContent = originalLabel;
    btn.classList.remove('copied');
  }, 1600);
}

/* ---------- 1. Hydrate Centralized Config & GitHub Star ---------- */
function applyConfig() {
  document.querySelectorAll('[data-github-link]').forEach((link) => {
    link.setAttribute('href', SITE_CONFIG.githubRepoUrl);
  });
  document.querySelectorAll('[data-config-version]').forEach((node) => {
    node.textContent = `v${SITE_CONFIG.version}`;
  });
  document.querySelectorAll('[data-mac-version]').forEach((node) => {
    node.textContent = `v${SITE_CONFIG.downloads.mac.version}`;
  });
  document.querySelectorAll('[data-mac-size]').forEach((node) => {
    node.textContent = SITE_CONFIG.downloads.mac.size;
  });
  document.querySelectorAll('[data-win-version]').forEach((node) => {
    node.textContent = `v${SITE_CONFIG.downloads.win.version}`;
  });
  document.querySelectorAll('[data-win-size]').forEach((node) => {
    node.textContent = SITE_CONFIG.downloads.win.size;
  });

  const androidLink = document.getElementById('dl-android-link');
  if (androidLink) androidLink.setAttribute('href', SITE_CONFIG.downloads.android.url);
}

async function fetchGithubStars() {
  if (!SITE_CONFIG.fetchGithubStars || !SITE_CONFIG.githubRepoSlug) return;
  const countNode = document.getElementById('github-star-count');
  if (!countNode) return;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://api.github.com/repos/${SITE_CONFIG.githubRepoSlug}`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) return;
    const data = await res.json();
    if (typeof data.stargazers_count === 'number' && data.stargazers_count >= 0) {
      countNode.textContent = data.stargazers_count >= 1000
        ? `${(data.stargazers_count / 1000).toFixed(1)}k`
        : String(data.stargazers_count);
      countNode.hidden = false;
    }
  } catch {
    // Graceful silent fallback when repo is private, rate-limited, or offline.
  }
}

/* ---------- 2. Interactive Sandbox ①: Quick-Capture & OCR ---------- */
const PASSAGES = {
  p1: {
    kind: '摘录',
    color: 'cream',
    defaultFolder: '灵感库',
    text: '「真正的阅读，是与自我的隐秘对话。知识不应成为负担，而应在思考的边缘自然沉淀，并保留每一次灵感的来处。」',
    source: 'notes.ceji.app · 理解心流与知识捕获',
  },
  p2: {
    kind: '提示词',
    color: 'sage',
    defaultFolder: '提示词',
    text: '「请基于我提供的 {{资料片段}}，用 {{受众}} 能秒懂的结构总结为 3 条可执行要点，并在末尾列出仍需核查的假设。」',
    source: 'notes.ceji.app · 提示词模板精选',
  },
  p3: {
    kind: '笔记',
    color: 'blue',
    defaultFolder: '工作资料',
    text: '「原文保存在本机 SQLite 数据库里。AI 能通过 MCP 查找和整理笔记，新想法单独追加，原文保持不变。」',
    source: 'notes.ceji.app · 本地记忆架构',
  },
  ocr: {
    kind: 'OCR 截图',
    color: 'rose',
    defaultFolder: '工作资料',
    text: 'Local-First Memory Architecture：1. Capture in < 2s without leaving reading context；2. 原图与 OCR 文本双存，支持 ⌘F 全文关键词检索；3. Zero cloud OCR upload。',
    source: '本机 Apple Vision OCR · 幻灯片区域截图',
  },
};

const INITIAL_SIDEBAR_CARDS = [
  { folder: '灵感库', color: 'cream', time: '2 分钟前', text: '把散落的想法收在屏幕边缘，写完就回原来的窗口继续思考。' },
  { folder: '提示词', color: 'sage', time: '今天 10:24', text: '深度提炼模板：请提取 3 个反直觉结论并附上原始引用段落。' },
  { folder: '工作资料', color: 'blue', time: '昨天', text: `本机 MCP 工具清单（共 ${SITE_CONFIG.mcpToolCount} 项，含只读检索与安全整理）。` },
];

function initCaptureSandbox() {
  const list = document.getElementById('docked-list');
  const countEl = document.getElementById('sidebar-count');
  const toastEl = document.getElementById('capture-toast');
  const quoteEl = document.getElementById('basket-quote');
  const kindEl = document.getElementById('basket-kind-badge');
  const sourceEl = document.getElementById('basket-source');
  const saveBtn = document.getElementById('basket-save-btn');
  const ocrBtn = document.getElementById('ocr-trigger-btn');
  const sandbox = document.getElementById('capture-sandbox');
  if (!list || !quoteEl || !saveBtn) return;

  let currentPassage = PASSAGES.p1;
  let currentFolder = '灵感库';
  let currentColor = 'cream';
  let cards = [...INITIAL_SIDEBAR_CARDS];
  let toastTimer = null;

  const renderCards = () => {
    list.replaceChildren(
      ...cards.map((card) =>
        el(
          'article',
          { className: `docked-card ${card.color}` },
          el(
            'div',
            { className: 'docked-card-head' },
            el('span', { className: 'docked-card-folder' }, card.folder),
            el('span', { className: 'docked-card-time' }, card.time)
          ),
          el('p', {}, card.text)
        )
      )
    );
    if (countEl) countEl.textContent = `${cards.length} 条记录`;
  };

  const selectFolderPill = (folderName, color) => {
    currentFolder = folderName;
    if (color) currentColor = color;
    document.querySelectorAll('.folder-pill').forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.folderName === folderName);
    });
  };

  const setPassage = (id) => {
    const p = PASSAGES[id];
    if (!p) return;
    currentPassage = p;
    quoteEl.textContent = p.text;
    if (kindEl) kindEl.textContent = p.kind;
    if (sourceEl) sourceEl.textContent = `来源：${p.source}`;
    selectFolderPill(p.defaultFolder, p.color);
    document.querySelectorAll('.article-highlight').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.passageId === id);
    });
  };

  const saveToSidebar = (overrideFolder, overrideColor) => {
    const folder = overrideFolder || currentFolder;
    const color = overrideColor || currentColor || currentPassage.color;
    cards = [
      { folder, color, time: '刚刚', text: currentPassage.text },
      ...cards.slice(0, 7),
    ];
    renderCards();
    if (toastEl) {
      toastEl.textContent = `已收入「${folder}」· 保留原文出处`;
      toastEl.hidden = false;
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => { toastEl.hidden = true; }, 2600);
    }
  };

  document.querySelectorAll('.article-highlight').forEach((btn) => {
    btn.addEventListener('click', () => setPassage(btn.dataset.passageId));
  });

  document.querySelectorAll('.folder-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      selectFolderPill(pill.dataset.folderName, pill.dataset.color);
      saveToSidebar(pill.dataset.folderName, pill.dataset.color);
    });
  });

  saveBtn.addEventListener('click', () => saveToSidebar());

  if (ocrBtn) {
    ocrBtn.addEventListener('click', () => {
      setPassage('ocr');
      saveToSidebar('工作资料', 'rose');
    });
  }

  // Mode Tabs: Selection vs OCR
  document.querySelectorAll('[data-capture-mode]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.captureMode;
      document.querySelectorAll('[data-capture-mode]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      const selView = document.getElementById('capture-mode-selection');
      const ocrView = document.getElementById('capture-mode-ocr');
      const urlEl = document.getElementById('capture-source-url');
      if (selView) selView.hidden = mode !== 'selection';
      if (ocrView) ocrView.hidden = mode !== 'ocr';
      if (urlEl) {
        urlEl.textContent = mode === 'ocr'
          ? 'Vision OCR · 本机离线框选模式'
          : 'https://notes.ceji.app/essay/calm-memory';
      }
      setPassage(mode === 'ocr' ? 'ocr' : 'p1');
    });
  });

  // Keyboard 1 / 2 / 3 quick save when focus is inside sandbox
  if (sandbox) {
    sandbox.addEventListener('keydown', (e) => {
      if (['1', '2', '3'].includes(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const pills = [...document.querySelectorAll('.folder-pill')];
        const target = pills[Number(e.key) - 1];
        if (target) {
          e.preventDefault();
          selectFolderPill(target.dataset.folderName, target.dataset.color);
          saveToSidebar(target.dataset.folderName, target.dataset.color);
        }
      }
    });
  }

  renderCards();
}

/* ---------- 3. Interactive Sandbox ②: Reading / Outline / Mindmap ---------- */
const OUTLINE_TREE_DATA = [
  {
    id: 'n1',
    text: '1. 贴边收集与无感捕获',
    heading: true,
    note: '不打断当前阅读节奏，2 秒内把内容留在手边。',
    children: [
      { id: 'n1a', text: '⌥⌘S 网页划词直采，保留加粗、列表与出处 URL' },
      { id: 'n1b', text: '⌘⇧X 区域框选 + 本机 Apple Vision 中英文离线 OCR' },
      { id: 'n1c', text: 'Chrome / Edge 伴侣扩展（免辅助功能权限直推收集盒）' },
    ],
  },
  {
    id: 'n2',
    text: '2. 四合一资产与三视图书写',
    heading: true,
    children: [
      { id: 'n2a', text: '笔记 / 摘录 / 提示词 / 技能共用一份本机 SQLite' },
      { id: 'n2b', text: '阅读 / 大纲 / 思维导图无缝切换，选区浮栏与 / 斜杠命令' },
      { id: 'n2c', text: '摘录保留 quote 与来源 hash，续写独立保存为「后续想法」' },
    ],
  },
  {
    id: 'n3',
    text: '3. 本机 MCP 与数据主权',
    heading: true,
    children: [
      { id: 'n3a', text: `内置 ${SITE_CONFIG.mcpToolCount} 个安全 MCP 工具，也可通过本地命令行 ceji 调用` },
      { id: 'n3b', text: 'Obsidian 单向增量镜像，永不静默删除或覆盖原文' },
    ],
  },
];

function initOutlineSandbox() {
  const tabsWrap = document.getElementById('sandbox-tabs');
  const glider = document.getElementById('sandbox-glider');
  const treeEl = document.getElementById('sandbox-outline-tree');
  const mapEl = document.getElementById('sandbox-map-canvas');
  if (!tabsWrap || !glider || !treeEl || !mapEl) return;

  const tabs = [...tabsWrap.querySelectorAll('[data-view-tab]')];
  const collapsed = new Set();
  let mapLayout = 'logic';

  const positionGlider = (activeTab) => {
    if (!activeTab) return;
    glider.style.width = `${activeTab.offsetWidth}px`;
    glider.style.transform = `translate3d(${activeTab.offsetLeft - 3}px, 0, 0)`;
  };

  const switchView = (view) => {
    tabs.forEach((tab) => {
      const active = tab.dataset.viewTab === view;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      if (active) positionGlider(tab);
    });
    ['read', 'outline', 'map'].forEach((id) => {
      const pane = document.getElementById(`sandbox-view-${id}`);
      if (pane) pane.hidden = id !== view;
    });
    if (view === 'map') renderMindmap();
  };

  const renderTree = () => {
    const rows = [];
    OUTLINE_TREE_DATA.forEach((branch) => {
      const isCollapsed = collapsed.has(branch.id);
      const hasChildren = Array.isArray(branch.children) && branch.children.length > 0;
      const toggle = el(
        'button',
        {
          type: 'button',
          className: 'ot-toggle',
          'aria-label': hasChildren ? (isCollapsed ? '展开分支' : '折叠分支') : '节点',
          'aria-expanded': hasChildren ? String(!isCollapsed) : undefined,
          onclick: hasChildren
            ? () => {
                if (collapsed.has(branch.id)) collapsed.delete(branch.id);
                else collapsed.add(branch.id);
                renderTree();
              }
            : null,
        },
        hasChildren
          ? el('span', { className: 'ot-caret' }, isCollapsed ? '▸' : '▾')
          : el('span', { className: 'ot-dot' })
      );

      const content = el(
        'div',
        { className: 'ot-content' },
        el(
          'div',
          { className: `ot-title${branch.heading ? ' is-heading' : ''}` },
          branch.text,
          isCollapsed ? el('span', { className: 'ot-hidden-badge' }, `+${branch.children.length}`) : null
        ),
        branch.note ? el('div', { className: 'ot-note' }, branch.note) : null
      );

      rows.push(el('div', { className: 'ot-row' }, toggle, content));

      if (hasChildren && !isCollapsed) {
        branch.children.forEach((child) => {
          rows.push(
            el(
              'div',
              { className: 'ot-row depth-1' },
              el('span', { className: 'ot-guide', style: 'left: 18px;', 'aria-hidden': 'true' }),
              el('span', { className: 'ot-toggle', 'aria-hidden': 'true' }, el('span', { className: 'ot-dot' })),
              el('div', { className: 'ot-content' }, child.text)
            )
          );
        });
      }
    });
    treeEl.replaceChildren(...rows);
  };

  const renderMindmap = () => {
    const branchColors = ['#A65032', '#2E6649', '#5D448A'];
    if (mapLayout === 'mind') {
      const svg = svgEl(
        'svg',
        { viewBox: '0 0 760 250', role: 'img', 'aria-label': '侧记思维导图分布视图' },
        // Center Root: (380, 125)
        // Left branches (branch 0)
        svgEl('path', { d: 'M 300 125 C 250 125, 250 56, 200 56', fill: 'none', stroke: '#A65032', 'stroke-width': 2 }),
        svgEl('path', { d: 'M 300 125 C 250 125, 250 125, 200 125', fill: 'none', stroke: '#A65032', 'stroke-width': 2 }),
        svgEl('path', { d: 'M 300 125 C 250 125, 250 194, 200 194', fill: 'none', stroke: '#A65032', 'stroke-width': 2 }),
        // Right branches (branch 1 & 2)
        svgEl('path', { d: 'M 460 125 C 510 125, 510 72, 558 72', fill: 'none', stroke: '#2E6649', 'stroke-width': 2 }),
        svgEl('path', { d: 'M 460 125 C 510 125, 510 176, 558 176', fill: 'none', stroke: '#5D448A', 'stroke-width': 2 }),
        // Root card
        svgEl('rect', { x: 300, y: 100, width: 160, height: 50, rx: 12, fill: '#17325C' }),
        svgEl('text', { x: 380, y: 130, 'text-anchor': 'middle', fill: '#FBF9F4', 'font-size': 15, 'font-weight': 700, 'font-family': 'Songti SC, serif' }, '侧记 · 记忆站'),
        // Left cards
        drawMapNode(24, 34, 176, 44, '#A65032', '⌥⌘S 网页划词直采'),
        drawMapNode(24, 103, 176, 44, '#A65032', '⌘⇧X 离线 Vision OCR'),
        drawMapNode(24, 172, 176, 44, '#A65032', '浏览器伴侣扩展'),
        // Right cards
        drawMapNode(558, 50, 178, 44, '#2E6649', '阅读 / 大纲 / 导图三视图'),
        drawMapNode(558, 154, 178, 44, '#5D448A', `本机 MCP ${SITE_CONFIG.mcpToolCount} 安全工具`)
      );
      mapEl.replaceChildren(svg);
      return;
    }

    // Logic chart (left -> right)
    const nodes = [
      { y: 44, label: '1. 贴边收集与随手采', sub: '划词 · OCR · 伴侣扩展', color: branchColors[0] },
      { y: 125, label: '2. 四合一资产与三视图', sub: '笔记 / 摘录 / 提示词 / 技能', color: branchColors[1] },
      { y: 206, label: '3. 本机 MCP 与镜像', sub: `${SITE_CONFIG.mcpToolCount} 安全工具 · Obsidian`, color: branchColors[2] },
    ];
    const svg = svgEl(
      'svg',
      { viewBox: '0 0 760 250', role: 'img', 'aria-label': '侧记逻辑导图视图' },
      // Curves root -> L1
      ...nodes.map((n) =>
        svgEl('path', {
          d: `M 192 125 C 242 125, 242 ${n.y}, 290 ${n.y}`,
          fill: 'none',
          stroke: n.color,
          'stroke-width': 2,
          opacity: 0.78,
        })
      ),
      // Curves L1 -> L2 chip
      ...nodes.map((n) =>
        svgEl('path', {
          d: `M 484 ${n.y} L 526 ${n.y}`,
          fill: 'none',
          stroke: n.color,
          'stroke-width': 1.5,
          opacity: 0.55,
        })
      ),
      // Root
      svgEl('rect', { x: 24, y: 99, width: 168, height: 52, rx: 12, fill: '#17325C' }),
      svgEl('text', { x: 108, y: 130, 'text-anchor': 'middle', fill: '#FBF9F4', 'font-size': 15, 'font-weight': 700, 'font-family': 'Songti SC, serif' }, '侧记 · 记忆站'),
      // L1 + L2
      ...nodes.flatMap((n) => [
        drawMapNode(290, n.y - 22, 194, 44, n.color, n.label),
        svgEl('rect', { x: 526, y: n.y - 16, width: 208, height: 32, rx: 999, fill: '#FFFFFF', stroke: '#E3DED3', 'stroke-width': 1 }),
        svgEl('text', { x: 630, y: n.y + 4, 'text-anchor': 'middle', fill: '#635F57', 'font-size': 12 }, n.sub),
      ])
    );
    mapEl.replaceChildren(svg);
  };

  function drawMapNode(x, y, w, h, color, label) {
    return svgEl(
      'g',
      {},
      svgEl('rect', { x, y, width: w, height: h, rx: 10, fill: '#FBF9F4', stroke: '#CFC9BC', 'stroke-width': 1 }),
      svgEl('rect', { x, y: y + 6, width: 4, height: h - 12, rx: 2, fill: color }),
      svgEl('text', { x: x + 16, y: y + h / 2 + 4.5, fill: '#1F2227', 'font-size': 12.5, 'font-weight': 600 }, label)
    );
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.viewTab));
  });

  document.querySelectorAll('[data-map-layout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mapLayout = btn.dataset.mapLayout;
      document.querySelectorAll('[data-map-layout]').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      renderMindmap();
    });
  });

  renderTree();
  renderMindmap();
  positionGlider(tabs[0]);
  window.addEventListener('resize', () => {
    const active = tabs.find((t) => t.classList.contains('active'));
    if (active) positionGlider(active);
  });
}

/* ---------- 4. Screen 4: MCP Inspector ---------- */
const MCP_CONFIGS = {
  claude: {
    path: 'claude_desktop_config.json',
    transport: 'stdio',
    code: `{
  "mcpServers": {
    "ceji": {
      "command": "node",
      "args": [
        "<侧记目录>/station/cli.mjs",
        "mcp", "--data-dir", "<资料库目录>"
      ]
    }
  }
}`,
  },
  cursor: {
    path: 'mcp.json · Token 仅存本机私密配置',
    transport: 'Streamable HTTP',
    code: `{
  "mcpServers": {
    "ceji-memory": {
      "url": "http://127.0.0.1:4318/mcp",
      "headers": {
        "Authorization":
          "Bearer <本地配对 Token>"
      }
    }
  }
}`,
  },
  codex: {
    path: 'config.toml',
    transport: 'stdio',
    code: `[mcp_servers.ceji]
command = "node"
args = [
  "<侧记目录>/station/cli.mjs",
  "mcp", "--data-dir", "<资料库目录>"
]`,
  },
};

const MCP_SCENARIOS = {
  search: {
    meta: '只读检索 · 不修改任何原始记录',
    code: `// search_memory
// 在笔记中查找「MCP 架构」
{
  "query": "MCP 架构",
  "kind": "note",
  "limit": 3
}

// get_memory
// 从搜索结果中选一条，按 ID 读取全文
{ "id": "<笔记 ID>" }`,
  },
  skill: {
    meta: '只读检索 · 读取已保存的写作技能',
    code: `// search_memory
// 只搜索技能库
{
  "query": "阅读摘要",
  "kind": "skill",
  "limit": 3
}

// get_memory
// 用搜索结果中的 ID 获取技能内容
{ "id": "<技能 ID>" }`,
  },
  append: {
    meta: '独立追加后续想法 · 原文保持零改动',
    code: `// append_memory
// 将新想法单独附在笔记后面
{
  "id": "<笔记 ID>",
  "body": "下次补一张 MCP 接入流程图。",
  "requestId": "<本次操作的唯一 ID>"
}

// 重试同一次追加时，沿用原来的 requestId。`,
  },
};

function initMcpInspector() {
  const cfgCode = document.getElementById('mcp-config-code');
  const cfgPath = document.getElementById('mcp-config-path');
  const transport = document.getElementById('mcp-transport');
  const copyBtn = document.getElementById('mcp-copy-btn');
  const scenCode = document.getElementById('mcp-scenario-code');
  const scenMeta = document.getElementById('mcp-scenario-meta');
  if (!cfgCode || !scenCode) return;

  let activeClient = 'claude';
  let copyTimer;
  const copyLabel = copyBtn?.textContent;
  const renderConfig = () => {
    const item = MCP_CONFIGS[activeClient];
    cfgCode.textContent = item.code;
    if (cfgPath) cfgPath.textContent = item.path;
    if (transport) transport.textContent = item.transport;
    if (copyBtn) {
      window.clearTimeout(copyTimer);
      copyBtn.textContent = copyLabel;
      copyBtn.classList.remove('copied');
    }
  };
  const renderScenario = (key) => {
    const item = MCP_SCENARIOS[key];
    scenCode.textContent = item.code;
    if (scenMeta) scenMeta.textContent = item.meta;
  };

  document.querySelectorAll('[data-mcp-client]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeClient = tab.dataset.mcpClient;
      document.querySelectorAll('[data-mcp-client]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderConfig();
    });
  });

  document.querySelectorAll('[data-mcp-scenario]').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('[data-mcp-scenario]').forEach((c) => {
        c.classList.toggle('active', c === chip);
      });
      renderScenario(chip.dataset.mcpScenario);
    });
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const client = activeClient;
      const ok = await copyText(MCP_CONFIGS[client].code);
      if (ok && client === activeClient) {
        window.clearTimeout(copyTimer);
        copyTimer = flashCopied(copyBtn, copyLabel, '已复制配置 ✓');
      }
    });
  }

  renderConfig();
  renderScenario('search');
}

/* ---------- 5. Dialogs & Scroll Reveal ---------- */
function detectPreferredOs() {
  const ua = `${navigator.userAgentData?.platform || ''} ${navigator.platform || ''} ${navigator.userAgent || ''}`.toLowerCase();
  return ua.includes('win') ? 'win' : 'mac';
}

function initDialogs() {
  const dlDialog = document.getElementById('download-dialog');
  const clDialog = document.getElementById('changelog-dialog');
  let activeOs = 'mac';

  const setDownloadOs = (os) => {
    activeOs = os === 'win' ? 'win' : 'mac';
    const otherOs = activeOs === 'win' ? 'mac' : 'win';
    const info = SITE_CONFIG.downloads[activeOs];
    const other = SITE_CONFIG.downloads[otherOs];

    document.querySelectorAll('[data-dl-os]').forEach((tab) => {
      const selected = tab.dataset.dlOs === activeOs;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });

    const nameEl = document.getElementById('dl-active-name');
    const metaEl = document.getElementById('dl-active-meta');
    const linkEl = document.getElementById('dl-active-link');
    const shaEl = document.getElementById('dl-active-sha');
    const tipMac = document.getElementById('dl-tip-mac');
    const tipWin = document.getElementById('dl-tip-win');
    const switchLabel = document.getElementById('dl-switch-other-label');
    const switchMeta = document.getElementById('dl-switch-other-meta');

    if (nameEl) nameEl.textContent = info.filename;
    if (metaEl) metaEl.textContent = `版本 v${info.version} · ${info.size} · ${info.osReq}`;
    if (linkEl) {
      linkEl.setAttribute('href', info.url);
      linkEl.textContent = info.ctaLabel;
    }
    if (shaEl) shaEl.textContent = info.sha256;
    if (tipMac) tipMac.hidden = activeOs !== 'mac';
    if (tipWin) tipWin.hidden = activeOs !== 'win';
    if (switchLabel) switchLabel.textContent = `切换到 ${other.shortLabel} 版`;
    if (switchMeta) switchMeta.textContent = `v${other.version} · ${other.size}`;
  };

  const wireBackdropClose = (dialog) => {
    if (!dialog) return;
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  };

  wireBackdropClose(dlDialog);
  wireBackdropClose(clDialog);

  document.querySelectorAll('[data-dl-os]').forEach((tab) => {
    tab.addEventListener('click', () => setDownloadOs(tab.dataset.dlOs));
  });

  const switchOtherBtn = document.getElementById('dl-switch-other-btn');
  if (switchOtherBtn) {
    switchOtherBtn.addEventListener('click', () => {
      setDownloadOs(activeOs === 'win' ? 'mac' : 'win');
    });
  }

  document.querySelectorAll('[data-open-download]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const requested = btn.dataset.openDownload;
      setDownloadOs(requested === 'win' || requested === 'mac' ? requested : detectPreferredOs());
      dlDialog?.showModal();
    });
  });
  document.querySelectorAll('[data-open-changelog], #open-changelog-btn').forEach((btn) => {
    btn.addEventListener('click', () => clDialog?.showModal());
  });
  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('dialog')?.close());
  });

  const shaBtn = document.getElementById('copy-sha-btn');
  if (shaBtn) {
    shaBtn.addEventListener('click', async () => {
      const sha = SITE_CONFIG.downloads[activeOs].sha256;
      if (await copyText(sha)) {
        flashCopied(shaBtn, '复制校验值', '已复制');
      }
    });
  }

  const xattrBtn = document.getElementById('copy-xattr-btn');
  if (xattrBtn) {
    xattrBtn.addEventListener('click', async () => {
      if (await copyText('xattr -cr /Applications/侧记.app')) {
        flashCopied(xattrBtn, '复制终端命令', '已复制');
      }
    });
  }

  setDownloadOs('mac');
}

function initScrollReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach((node) => node.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
  );
  items.forEach((node) => io.observe(node));
}

/* ---------- Boot ---------- */
applyConfig();
initCaptureSandbox();
initOutlineSandbox();
initMcpInspector();
initDialogs();
initScrollReveal();
void fetchGithubStars();
