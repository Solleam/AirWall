<div align="center">
  <p>
    <a href="README.md"><img src="https://img.shields.io/badge/Language-English-334155?style=for-the-badge" alt="English"></a>
    <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/%E8%AF%AD%E8%A8%80-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-0369a1?style=for-the-badge" alt="简体中文"></a>
  </p>

  <img src="icons/icon-128.png" width="96" height="96" alt="AirWall Logo">
  <h1>AirWall</h1>
  <p><strong>面向全球用户的轻盈通透玻璃拟态 Chrome 新标签页与动态壁纸主题</strong></p>
  <p>
    <a href="https://airwall.solleam.com/"><b>官方网站 (airwall.solleam.com)</b></a> ·
    <a href="https://airwall.solleam.com/en/"><b>English Site (airwall.solleam.com/en/)</b></a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Manifest-V3-0369a1?style=flat-square" alt="Manifest V3">
    <img src="https://img.shields.io/badge/Stack-Vanilla%20HTML%2FCSS%2FJS-047857?style=flat-square" alt="Vanilla Web">
    <img src="https://img.shields.io/badge/%E5%8F%8C%E8%AF%AD%E6%94%AF%E6%8C%81-English%20%7C%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-be185d?style=flat-square" alt="双语支持">
    <img src="https://img.shields.io/badge/Permissions-storage%20%7C%20favicon%20%7C%20topSites-4338ca?style=flat-square" alt="最小权限">
    <img src="https://img.shields.io/badge/License-GPL--3.0-0f766e?style=flat-square" alt="GPL-3.0 协议">
    <img src="https://img.shields.io/badge/Privacy-100%25%20Local-0f172a?style=flat-square" alt="本地隐私">
  </p>
</div>

**AirWall** 是一款基于 **Chrome Manifest V3** 原生构建的新标签页（New Tab）壁纸与主题扩展。它以「轻盈、通透、低干扰」为设计核心，内置多套纯 CSS 驱动的空气感动态渐变壁纸与玻璃拟态组件，支持浅/深色自动适配、本地壁纸上传、**中英文双语一键切换**与多标签页即时同步，全程零外部依赖、零网络追踪。

---

## 界面预览

### 新标签页（浅色模式 · 晴空微风 / 深色模式 · 极光轻纱）

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/preview-light.png" alt="AirWall 浅色模式预览">
      <br>
      <sub><b>晴空浅色（晴空微风 Ether Mist）</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/preview-dark.png" alt="AirWall 深色模式预览">
      <br>
      <sub><b>静谧深色（极光轻纱 Aurora Silk）</b></sub>
    </td>
  </tr>
</table>

### 主题定制抽屉 & 工具栏快捷弹窗

<table>
  <tr>
    <td align="center" width="64%">
      <img src="docs/images/preview-dark-drawer.png" alt="AirWall 右侧主题定制抽屉">
      <br>
      <sub><b>新标签页右侧滑出「主题定制」面板</b></sub>
    </td>
    <td align="center" width="36%">
      <img src="docs/images/preview-popup.png" width="280" alt="AirWall 工具栏弹窗">
      <br>
      <sub><b>Chrome 工具栏弹窗（暮色云岚）</b></sub>
    </td>
  </tr>
</table>

---

## 核心特性

- **中英文双语体验（`English` / `简体中文`）**：原生支持 Chrome `_locales` 多语言清单与自动浏览器语言识别，可在「主题定制」抽屉与工具栏弹窗中一键切换界面语言。
- **极简无干扰桌面与有序设置层级**：桌面仅保留右上角一颗「主题定制」入口；其余功能按 iPhone 式交互哲学梳理为四层有序结构（外观与壁纸 → 玻璃质感 → 桌面组件 → 语言与维护），常用优先、低频收拢。
- **空气感玻璃拟态视觉**：采用原生 CSS `backdrop-filter`、`color-scheme: light dark`、`light-dark()` 与 `color-mix(in oklab, ...)` 构建自适应玻璃层，首屏同步注入主题偏好，打开新标签页不闪屏。
- **6 套内置动态壁纸与微风呼吸动效**：纯 CSS 渐变、柔光光斑慢速漂移与微风扫光层渲染，本地自定义壁纸亦支持轻柔呼吸动效；可随时在抽屉或弹窗关闭，并尊重系统 `prefers-reduced-motion` 与高对比度模式（`forced-colors`）。
- **本地自定义壁纸**：支持上传任意本地图片，在浏览器端自动通过 `<canvas>` 压缩裁剪（最大 1920×1080 WebP/JPEG）后离线保存于 `chrome.storage.local`。
- **玻璃质感实时精调**：在右侧「主题定制」抽屉中拖动滑块即可实时预览 **背景模糊度（4–40px）**、**玻璃通透度（25–90%）** 与 **背景遮罩浓度（0–60%）**。
- **高效新标签页组件**：
  - **等宽数字时钟与问候语**：支持 12/24 小时制切换、可选秒数显示、根据语言与时段展示本地化日期和问候。
  - **聚合搜索栏**：内置 Google、Bing、DuckDuckGo、百度、GitHub 切换；支持输入域名/URL 直接跳转；**兼容中文输入法（IME）组合输入**，拼音选词回车不会误提交。
  - **8 列居中快捷导航坞**：每行最多整齐排布 8 个紧凑玻璃书签（不足一行自动居中），**首次安装自动导入浏览器常访问快捷站点**（并支持在设置中按需一键导入书签栏）、支持**动态获取网站真实 Favicon 图标**（12 小时缓存自动复检、失败优雅回退首字母徽章、支持手动刷新图标）、**丝滑 FLIP 拖拽排序与 `Alt + 方向键` 键盘换位**；「添加快捷」入口平时自动隐藏不占桌面空间，悬停/聚焦或进入「主题定制」即可随时添加。
  - **今日聚焦便签**：轻量单行专注备忘，输入后自动防抖保存。
- **工具栏 Popup 实时联动**：点击浏览器右上角 AirWall 图标即可快速切换语言、浅/深色模式、壁纸主题、动态微风与组件开关，所有已打开的新标签页会通过 `chrome.storage.onChanged` 毫秒级同步更新。

---

## 内置空气感壁纸预设

| 预设 ID | 中文名称 | 英文名称 | 视觉调性 | 强调色（浅色 / 深色） |
| :--- | :--- | :--- | :--- | :--- |
| `ether-mist` | **晴空微风** | Ether Mist | 清透天蓝、冰晶青与柔白空气层 | `#0369a1` / `#38bdf8` |
| `aurora-silk` | **极光轻纱** | Aurora Silk | 翡翠青、薄荷蓝与微紫极光 | `#047857` / `#34d399` |
| `peach-cloud` | **暮色云岚** | Sunset Cloud | 柔粉桃、暖杏橙与晚霞紫 | `#be185d` / `#f472b6` |
| `glacier-glass` | **冰川棱镜** | Glacier Prism | 冷冽银灰、极地冰蓝与深海靛 | `#1d4ed8` / `#60a5fa` |
| `forest-dew` | **森氧晨露** | Forest Dew | 青柠浅绿、松烟墨绿与晨雾 | `#15803d` / `#4ade80` |
| `obsidian-air` | **曜石微澜** | Obsidian Air | 极简低饱和灰蓝与深空质感 | `#4338ca` / `#818cf8` |

---

## 安装与本地运行

1. 克隆仓库到本地：
   ```zsh
   git clone git@github.com:Solleam/AirWall.git
   ```
2. 打开 Chrome 浏览器，访问地址栏：
   ```text
   chrome://extensions/
   ```
3. 打开右上角的 **开发者模式（Developer mode）**。
4. 点击左上角 **加载已解压的扩展程序（Load unpacked）**，选择克隆下来的 `AirWall` 文件夹。
5. 建议在工具栏右上角「拼图」菜单中将 **AirWall** 固定，新建标签页即可体验。

---

## 快捷键与使用技巧

| 操作 | 说明 |
| :--- | :--- |
| `/` | 在空闲状态下快速将焦点移至搜索框 |
| `Enter` | 提交搜索或直接打开输入的网址（支持中文输入法防误触） |
| 拖拽卡片 / `Alt + 方向键` | 调整快捷方式顺序（拖拽中按 `Esc` 可取消还原） |
| 悬停书签区 / 主题定制 | 唤出隐藏的「+ 添加快捷」入口 |
| 悬停快捷卡片 → `⋯` | 编辑或删除对应的快捷导航网站 |
| `Esc` / 点击空白遮罩 | 关闭右侧「主题定制」抽屉或「快捷方式编辑」弹窗 |
| 刷新图标 / 导出 / 恢复默认 | 重新拉取网站图标或导出/导入 `airwall-config.json` |

---

## 项目结构与架构

```text
AirWall/
├── LICENSE                       # GNU General Public License v3.0 开源协议
├── NOTICE                        # 原始开发者署名与名称/图标版权保留声明
├── manifest.json                 # Chrome Extension Manifest V3 配置
├── _locales/
│   ├── en/messages.json          # 英文扩展元数据
│   └── zh_CN/messages.json       # 简体中文扩展元数据
├── background/
│   └── service-worker.js         # 扩展安装时初始化默认配置
├── icons/
│   ├── icon-16.png               # 工具栏小图标 (16×16)
│   ├── icon-48.png               # 扩展管理页图标 (48×48)
│   └── icon-128.png              # 商店与展示图标 (128×128)
├── shared/
│   ├── theme-boot.js             # 首屏同步脚本，防止深浅色切换闪屏 (FOUC)
│   ├── tokens.css                # light-dark() 与玻璃拟态 CSS 设计令牌
│   ├── i18n.js                   # 中英文双语词典与语言解析工具
│   ├── favicon.js                # 网站真实 Favicon 动态获取与 12 小时缓存
│   ├── shortcut-import.js        # 首次安装常访问自动导入与按需书签栏导入
│   └── presets.js                # 预设色板、默认配置、存储读写与 URL 校验
├── newtab/
│   ├── newtab.html               # 新标签页文档结构与弹窗/抽屉标记
│   ├── newtab.css                # 空气感背景动效、玻璃卡片与抽屉样式
│   └── newtab.js                 # 时钟、搜索、拖拽排序快捷方式与设置面板
├── popup/
│   ├── popup.html                # 工具栏弹出面板
│   ├── popup.css                 # 弹窗玻璃拟态样式
│   └── popup.js                  # 快速切换语言、主题与组件显隐
├── site/                         # 官方双语展示网站 (airwall.solleam.com)
└── docs/
    └── images/                   # 中英文 README 预览截图
```

### 状态同步架构

```mermaid
flowchart LR
  SW["service-worker.js<br/>(onInstalled 写入默认配置)"] -->|初始化| Store[("chrome.storage.local<br/>airwall_settings")]
  Popup["工具栏弹窗<br/>popup.js"] -->|saveSettings| Store
  NewTab["新标签页<br/>newtab.js"] -->|saveSettings| Store
  Store -->|chrome.storage.onChanged| NewTab
  Store -->|chrome.storage.onChanged| Popup
  Boot["shared/theme-boot.js<br/>(同步读取 localStorage)"] -->|首屏防闪屏| NewTab
  Boot -->|首屏防闪屏| Popup
```

---

## 隐私与权限声明

- **最小权限原则**：`manifest.json` 仅申请 `"storage"`、`"favicon"` 与 `"topSites"`（书签栏 `"bookmarks"` 为可选权限，仅在用户主动点击「导入书签栏」时按需授权），不申请 `tabs`、`history` 或任何网页注入权限。
- **完全离线存储**：所有主题设置、快捷导航、今日聚焦文字及自定义本地壁纸均只存储在用户本地浏览器中，不向任何第三方服务器发送数据。

---

## 开源协议与版权声明

- **源代码协议（[LICENSE](LICENSE)）**：本项目源代码采用 **GNU GPL v3.0** 协议开源。基于本项目进行二次开发或公开分发衍生作品时，**必须继续以 GPL-3.0 协议保持开源**，**不得删除 `LICENSE` 与 `NOTICE` 协议声明文件**，并须**明确署名原始开发者 [Solleam](https://github.com/Solleam/AirWall)**。
- **名称与图标版权保留（[NOTICE](NOTICE)）**：依据 GPL-3.0 第 7(e) 条，“**AirWall**” 插件名称及官方图标资产（`icons/icon-*.png`、`site/img/logo.png`、`site/favicon.png`）保留全部版权，归原始开发者 **Solleam** 所有。未经原作者书面许可，衍生项目不得直接沿用“AirWall”名称或上述官方图标对外发布。
