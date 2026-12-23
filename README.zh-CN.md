<div align="center">
  <p>
    <a href="README.md"><img src="https://img.shields.io/badge/Language-English-334155?style=for-the-badge" alt="English"></a>
    <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/%E8%AF%AD%E8%A8%80-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-0369a1?style=for-the-badge" alt="简体中文"></a>
  </p>

  <img src="icons/icon-128.png" width="96" height="96" alt="AirWall Logo">
  <h1>AirWall</h1>
  <p><strong>轻盈通透的空气感玻璃拟态 Chrome 新标签页、智能 OmniBox 与本地百宝箱</strong></p>
  <p>
    <a href="https://airwall.solleam.com/"><b>官方网站 (airwall.solleam.com)</b></a> ·
    <a href="https://airwall.solleam.com/en/"><b>English Site (airwall.solleam.com/en/)</b></a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Manifest-V3-0369a1?style=flat-square" alt="Manifest V3">
    <img src="https://img.shields.io/badge/Stack-Vanilla%20HTML%2FCSS%2FJS-047857?style=flat-square" alt="Vanilla Web">
    <img src="https://img.shields.io/badge/%E5%8F%8C%E8%AF%AD%E6%94%AF%E6%8C%81-English%20%7C%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-be185d?style=flat-square" alt="双语支持">
    <img src="https://img.shields.io/badge/Permissions-%E6%9D%83%E9%99%90%E6%8C%89%E9%9C%80%E7%94%B3%E8%AF%B7-4338ca?style=flat-square" alt="权限按需申请">
    <img src="https://img.shields.io/badge/License-GPL--3.0-0f766e?style=flat-square" alt="GPL-3.0 协议">
    <img src="https://img.shields.io/badge/Privacy-100%25%20%E6%9C%AC%E5%9C%B0%E4%BC%98%E5%85%88-0f172a?style=flat-square" alt="本地隐私">
  </p>
</div>

**AirWall** 是一款基于 **Chrome Manifest V3** 原生打造的空气感玻璃拟态新标签页与轻量化桌面工作台。它将 **6 套高通透棱镜渐变壁纸**、**昼夜流转光影**、**多壁纸轮换与主色调自动取色**、**OmniBox 命令搜索栏**（`=算式`、`ai 提问`、`@引擎`、`/工具`）、**多场景书签分组**、**一键标签页工作组收纳**以及独立的 **「工具 / 小游戏」空间**（前置自拍镜、计算器、备忘录贴纸、跨页常驻白噪音、番茄专注钟、坦克大战、俄罗斯方块与 AI 导航）融为一体，全程**无广告、无资讯流、零隐私埋点**。

---

## 界面预览

### 新标签页（晴空浅色 · 极光深色）

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/preview-light.png" alt="AirWall 浅色模式预览">
      <br>
      <sub><b>晴空浅色 — 场景分组切换、OmniBox 搜索与实时状态胶囊</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/preview-dark.png" alt="AirWall 深色模式预览">
      <br>
      <sub><b>静谧深色 — 高透极光玻璃质感与置顶便签联动</b></sub>
    </td>
  </tr>
</table>

### 工具 / 小游戏大厅 · 主题定制抽屉 · 工具栏弹窗

<table>
  <tr>
    <td align="center" width="100%" colspan="2">
      <img src="docs/images/preview-hub.png" alt="AirWall 工具与小游戏大厅预览">
      <br>
      <sub><b>工具 / 小游戏大厅 — 自拍镜、计算器、贴纸、跨页白噪音、番茄钟、坦克大战、俄罗斯方块与 AI 导航</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="64%">
      <img src="docs/images/preview-dark-drawer.png" alt="AirWall 右侧主题定制抽屉">
      <br>
      <sub><b>右侧滑出「主题定制」面板（昼夜流转、5 图壁纸画廊、云同步与工作组恢复）</b></sub>
    </td>
    <td align="center" width="36%">
      <img src="docs/images/preview-popup.png" width="280" alt="AirWall 工具栏弹窗">
      <br>
      <sub><b>Chrome 工具栏快捷弹窗与一键收纳标签页</b></sub>
    </td>
  </tr>
</table>

---

## 核心特性

- **高通透空气玻璃视觉 &amp; 6 套棱镜流光壁纸**：内置多层氛围梯度、棱镜折射光影层（`.wallpaper-prism`）与上下内高光玻璃边缘；首屏同步注入主题，零闪屏加载，全面适配系统减弱动态效果与高对比度模式。
- **昼夜流转 + 多壁纸轮换 + 自动取色**：
  - 外观支持 **跟随系统 / 浅色 / 深色 / 昼夜流转**，从清晨、晴昼、落日到深夜自动流转氛围光影。
  - 支持在本地保存最多 **5 张自定义壁纸**缩略图画廊，可设「固定当前 / 每次新标签页轮换 / 每日更换」，并自动提取图片饱和主色调作为全页 `--aw-accent` 主题色。
- **OmniBox 智能搜索与玻璃引擎菜单（按 `/` 快速聚焦）**：
  - 原生毛玻璃 Popover 引擎菜单，告别生硬的系统 `<select>` 下拉框；内置 Google、Bing、DuckDuckGo、百度、GitHub，并完整兼容中文输入法 `isComposing` 防误触。
  - **`= 算式` 实时计算**：输入 `= (12 + 8) * 3` 立即显示答案，回车一键复制。
  - **`ai 提问` 一键直达**：自动复制问题并唤醒你在设置中指定的默认 AI（ChatGPT / Claude / Gemini / DeepSeek / Kimi / Perplexity）。
  - **`@引擎` &amp; `/工具` 快捷指令**：输入 `@gh` `@b` 秒切引擎；输入 `/mirror` `/tank` `/notes` `/noise` 直跳对应工具。
  - **多源实时联想**：同步检索全部分组快捷方式、已授权书签及浏览历史（均严格按需申请权限）。
- **多场景书签分组（`日常` / `工作` / `灵感`）**：
  - 快捷栏上方提供轻量化分组切换药丸（支持 `Alt + 1/2/3` 快捷键），最多 8 列对称排布，支持动态 Favicon 图标获取、丝滑 FLIP 拖拽与 `Alt + 方向键` 排序，并内建两步式首次安装引导与云端同步书签栏一键导入。
- **「工具 / 小游戏」独立灵感空间（[hub/hub.html](hub/hub.html)）**：
  - **自拍镜**：仅在点击开启后通过 `getUserMedia` 调用前置摄像头，支持镜像翻转、屏幕补光滑块、多镜头切换与本地 PNG 拍照保存。
  - **计算器**：安全递归下降算式解析，支持键盘直输、计算历史回填与复制。
  - **备忘录贴纸**：多色玻璃便利贴自动本地保存，置顶内容会柔和联动显示在新标签页「今日聚焦」右侧。
  - **后台常驻白噪音混音**：纯 Web Audio API 合成春雨、海浪、壁炉、林风、粉红专注白噪，通过 Chrome **Offscreen Document** 实现切回新标签页后持续播音，并在主屏左上角展示极简可点停胶囊。
  - **同步番茄专注钟**：25 / 5 / 15 分钟倒计时与轻柔提示音，实时状态与新标签页胶囊双向同步。
  - **经典小游戏**：**坦克大战**（13×13 砖墙/钢墙/草丛/护盾波次/触屏按键）与 **俄罗斯方块**（7-bag 随机/幽灵落点/暂存/硬降落），本地记录最高分。
  - **AI 效率工具导航**：内置主流 AI 工具 + 常用指令模板一键复制 + 自定义 AI 链接管理。
- **标签页一键收纳与跨设备云同步**：
  - 在 Popup 或主题抽屉点击「收纳当前窗口标签页」，将所有打开网页存为工作组随时整组恢复；支持一键开启 `chrome.storage.sync` 跨设备云同步与 JSON 导入导出。

---

## 内置空气感壁纸预设

| 预设 ID | 中文名称 | 英文名称 | 视觉调性 | 强调色（浅色 / 深色） |
| :--- | :--- | :--- | :--- | :--- |
| `ether-mist` | **晴空微风** | Ether Mist | 晶莹冰天蓝、紫罗兰雾与通透棱镜光 | `#0369a1` / `#38bdf8` |
| `aurora-silk` | **极光轻纱** | Aurora Silk | 翡翠薄荷、碧海青与极光微紫辉光 | `#047857` / `#34d399` |
| `peach-cloud` | **暮色云岚** | Sunset Cloud | 柔杏暖橙、蔷薇粉与暮色紫岚 | `#be185d` / `#f472b6` |
| `glacier-glass` | **冰川棱镜** | Glacier Prism | 清冽冰蓝、极地青与蓝靛冷光 | `#1d4ed8` / `#60a5fa` |
| `forest-dew` | **森氧晨露** | Forest Dew | 晨露翠绿、浅松碧与森氧微光 | `#15803d` / `#4ade80` |
| `obsidian-air` | **曜石微澜** | Obsidian Air | 靛蓝微光、淡薰衣草雾与深邃曜石 | `#4338ca` / `#818cf8` |

---

## 安装与本地运行

1. 克隆仓库到本地：
   ```zsh
   git clone git@github.com:Solleam/AirWall.git
   ```
2. 打开 Chrome 访问 `chrome://extensions/` 并开启右上角 **开发者模式**。
3. 点击 **加载已解压的扩展程序（Load unpacked）**，选择克隆的 `AirWall` 文件夹。
4. 在扩展菜单固定 **AirWall**，即可随时通过弹窗一键收纳标签页或切换主题。

---

## 快捷键与效率技巧

| 操作 | 说明 |
| :--- | :--- |
| `/` | 空闲时一键聚焦顶部 OmniBox 搜索框 |
| `= 算式` / `ai 提问` | 实时计算并复制答案 / 复制提问直达首选 AI |
| `@引擎` / `/工具` | 秒切搜索引擎（`@g` `@b` `@bd` `@ddg` `@gh`）或直跳小工具（`/tank` `/noise` `/mirror`） |
| `Alt + 1 / 2 / 3` | 在「日常」「工作」「灵感」三组书签工作区间秒速切换 |
| 拖拽 / `Alt + 方向键` | 自由调整快捷方式顺序（拖拽中按 `Esc` 可取消还原） |
| `Esc` / 点击遮罩 | 退出当前工具、关闭抽屉或编辑弹窗 |

---

## 项目结构

```text
AirWall/
├── LICENSE                       # GNU General Public License v3.0 开源协议
├── NOTICE                        # 原作者署名与名称/图标版权声明
├── manifest.json                 # Chrome MV3 清单（storage, favicon, offscreen + 按需可选权限）
├── _locales/                     # 中英文扩展名称与描述
├── background/
│   └── service-worker.js         # 首次安装初始化、书签兜底读取与 Offscreen 音频协调
├── offscreen/
│   ├── audio.html & audio.js     # MV3 离屏白噪音常驻播放宿主
├── shared/
│   ├── theme-boot.js             # 首屏同步脚本，防止浅/深/昼夜切换闪屏
│   ├── tokens.css                # 玻璃拟态令牌与高光边框变量
│   ├── i18n.js                   # 中英文双语词典
│   ├── presets.js                # 壁纸预设、工作区、昼夜模式、本地与云同步存储
│   ├── color-extract.js          # 自定义壁纸 Canvas 主色调自动提取
│   ├── math-eval.js              # CSP 安全的递归下降算式解析器
│   ├── omnibox.js                # OmniBox 命令与多源联想引擎
│   ├── noise-synth.js            # Web Audio 5 轨声景合成引擎
│   ├── pomo-state.js             # 跨页同步番茄专注钟状态
│   ├── sessions.js               # 当前窗口标签页工作组收纳与恢复
│   ├── bookmarks-import.js       # 兼容账号同步书签栏的导入工具
│   └── favicon.js                # 网站真实 Favicon 动态获取与 12 小时缓存
├── newtab/                       # 主桌面、OmniBox、工作区、引导流与定制抽屉
├── hub/                          # 工具 / 小游戏大厅与独立模块化工具/游戏
├── popup/                        # 工具栏快捷控制与窗口标签页收纳弹窗
├── site/                         # 官方双语展示站 (airwall.solleam.com)
└── docs/images/                  # 中英文高清预览截图
```

---

## 隐私与权限声明

- **基础权限**：仅默认声明 `"storage"`（保存本地配置）、`"favicon"`（显示网站图标）与 `"offscreen"`（仅在你手动开启白噪音时用于后台持续播音）。
- **可选权限按需触发**：`"bookmarks"`、`"history"`、`"tabs"` 仅在你明确点击「从书签栏导入」「开启浏览历史联想」「收纳当前窗口标签页」时按需请求授权；「自拍镜」仅在点击开启后于本地调用前置摄像头并随时彻底释放轨道。
- **100% 本地优先**：零远程统计、零广告追踪、本地壁纸不上传任何服务器。

---

## 开源协议与版权声明

- **源代码协议（[LICENSE](LICENSE)）**：本项目采用 **GNU GPL v3.0** 协议开源。基于本项目进行修改或公开分发衍生作品时，**必须继续以 GPL-3.0 协议开源**、**不得删除 `LICENSE` 与 `NOTICE` 文件**，并须**明确注明原始开发者 [Solleam](https://github.com/Solleam)**。
- **名称与图标版权保留（[NOTICE](NOTICE)）**：依据 GPL-3.0 第 7(e) 条，“**AirWall**” 插件名称与官方图标资产（`icons/icon-*.png`、`site/img/logo.png`、`site/favicon.png`）保留全部版权，归原始开发者 **Solleam** 所有。
