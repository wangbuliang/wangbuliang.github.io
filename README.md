# Violet's Blog —— 从零到上线

一个纯静态个人博客：HTML + CSS + JavaScript，零构建步骤、零依赖、免费托管。  
项目目录：`E:\我的blog网站`

---

## 0. 先把三个概念弄明白

| 概念   | 通俗解释                  | 本站的方案                   |
| ---- | --------------------- | ----------------------- |
| 域名   | 别人访问你网站时输入的地址         | `wangbuliang.github.io` |
| 服务器  | 存放网站文件、别人访问时把文件发出去的电脑 | GitHub 的服务器             |
| 托管服务 | 替你管理服务器和域名的平台         | GitHub Pages            |

**本站不需要你自己买服务器，也不需要装服务器软件。** GitHub Pages 会替你做这件事。

---

## 1. 永久免费域名

推荐直接使用：**<https://wangbuliang.github.io/>**

- 完全免费，没有到期日，只要你的 GitHub 账号还在就一直有效。
- 仓库名必须是 `wangbuliang.github.io`，网址才会是这个形状。
- 备选方案：Cloudflare Pages 会送 `你的项目.pages.dev`，同样永久免费。

**为什么不能有一个永久免费的 `hamlet.com` 这样的独立域名？**  
独立域名需要每年向注册局缴费，过去有 Freenom 提供免费 `.tk/.ml` 域名，但已在 2023 年停止免费注册。所以真正能永久免费用的，是平台送的二级域名（`username.github.io` / `*.pages.dev`）。以后你愿意花钱买 `hamlet.blog` 这类域名，也可以绑定到 GitHub Pages 上，不影响现有内容。

---

## 2. 需要安装的软件（只有两个是必需的）

| 软件                     | 必需？     | 作用             | 为什么需要                            |
| ---------------------- | ------- | -------------- | -------------------------------- |
| **Git**                | 必需      | 把本地文件传到 GitHub | GitHub 通过 Git 接收你的代码；没有它就无法上传    |
| **浏览器**（Chrome / Edge） | 必需      | 预览网站、检查效果      | 网站最终就是在浏览器里运行的                   |
| **VS Code**            | 推荐      | 修改代码更舒服        | 不是必需，记事本也能改；VS Code 有语法高亮和实时预览插件 |
| Node.js / 数据库 / Nginx  | **不需要** | ——             | 这是纯静态站，不需要构建工具；评论区若启用，数据由 GitHub Discussions 代管（见 6.5 节），依然不用你装数据库 |

下载：

- Git：<https://git-scm.com/download/win>
- VS Code：<https://code.visualstudio.com/>

**不需要安装任何服务器软件。** 网站文件是 GitHub 的服务器在托管。

---

## 3. 在本地预览

最简单：双击 `index.html`，用浏览器打开即可。

更推荐（VS Code 用户）：

1. 用 VS Code 打开 `E:\我的blog网站` 文件夹
2. 扩展市场搜索并安装 **Live Server**
3. 右键 `index.html` → "Open with Live Server"

为什么这样就行？因为这是静态站：浏览器直接读取 HTML/CSS/JS 文件，不需要执行后端程序。

---

## 4. 项目结构

```
E:\我的blog网站\
├── index.html                 页面骨架（导航、三栏、搜索框、播放器）
├── css\style.css              所有样式；配色变量在最顶部
├── js\data.js                 ★ 你主要改这个：站点信息 + 文章数据
├── js\app.js                  把数据渲染成页面的逻辑（暂时不用改）
├── assets\
│   ├── cyber-lake.webp        ★ 轮播背景 1：霓虹蓝湖（AI 生成）
│   ├── cyber-castle.webp     ★ 轮播背景 2：霓虹樱花城堡（AI 生成）
│   ├── cyber-forest.webp      ★ 轮播背景 3：全息魔法森林（AI 生成）
│   ├── cyber-bloom.webp       ★ 轮播背景 4：樱花星河镜湖（AI 生成）
│   ├── moonlit-lake.webp      备用背景：清亮蓝白夜湖（AI 生成）
│   ├── night-lake.webp        备用背景：深蓝夜色湖面（AI 生成）
│   ├── maid-pose-1.webp       ★ 角色动作 1：全身自然站立（AI 生成 + 抠图）
│   ├── maid-pose-2.webp       ★ 角色动作 2：抬手打招呼（基于同图编辑 + 抠图）
│   ├── maid-pose-3.webp       ★ 角色动作 3：双手端茶盘（基于同图编辑 + 抠图）
│   ├── anime-dusk.webp        内页背景：anime 风格暮色（AI 生成）
│   ├── dusk-cabin.webp        备用背景：写实暮色小屋（AI 生成）
│   ├── chibi-mascot.webp      ★ 原创 chibi 吉祥物（AI 生成 + 抠图）
│   ├── music-cover.webp       抽象音乐封面（AI 生成）
│   ├── ambient-demo.wav       示例环境音（程序生成的演示音频）
│   ├── avatar-character.webp  ★ 头像：蓝发猫耳少女（由用户提供的图片抠图）
│   └── avatar-placeholder.svg 字母头像备用占位图
├── feed.xml                   简单的 RSS 订阅文件（新增文章后需手动补一条）
├── .nojekyll                  告诉 GitHub 不要跳过文件，Pages 必需
└── README.md                  本说明
```

---

## 5. 怎么改成你自己的博客

### 改名字、签名、公告、音乐

打开 `js/data.js`，修改 `SITE` 对象里的对应值，保存后刷新网页。

### 添加一篇文章

在 `POSTS` 数组里复制一个对象，改成你自己的内容：

```js
{
  id: "my-first-post",        // 英文短名，不能和别的文章重复
  date: "2026-12-22",         // 日期，格式 YYYY-MM-DD
  category: "学习笔记",        // 分类
  tags: ["前端", "记录"],      // 标签，可以有多个
  title: "文章标题",
  excerpt: "一句话摘要，显示在列表和搜索里",
  cover: "assets/cover-hello.webp",  // 封面图（列表卡片和文章顶部横幅）
  content: "<p>正文写在这里，用 HTML 标签包裹。</p>",
  demo: true                  // 自己的文章请删掉这一行
}
```

**示例文章都带 `demo: true`，页面上会显示「示例」标记。** 换成你自己的文章时删掉这一行，标记就消失了。

### 添加链接

站里有三处「链接」，别改错地方：

1. **友链 / 链接页**（最常用）：打开 `js/data.js`，在 `SITE.links` 数组里复制一个对象：
   ```js
   { name: "站名", url: "https://example.com", desc: "一句话说明" }
   ```
   保存刷新，它就会出现在 `#/links` 页面。外链自动带 `target="_blank" rel="noopener"`，不用你写。
2. **文章正文里的链接**：`content` 本来就是 HTML，直接写 `<a href="https://..." target="_blank" rel="noopener">文字</a>`。
3. **顶部导航栏**：写死在 `index.html` 的 `<ul class="nav-list" id="navList">` 里，带 `.has-drop` 的是下拉菜单。初学阶段先别动这里，改错结构导航会失效。

### 添加视频

可以，文章支持两种放法。给文章对象加一个 `video` 字段即可，代码会自动生成 16:9 的响应式容器，手机上也不会撑破页面。

**方式 A：嵌入 B 站 / YouTube（推荐）**

1. 在视频页点「分享」→「嵌入代码」，复制 `<iframe>` 里的 `src`（形如 `//player.bilibili.com/player.html?bvid=...&page=1`）
2. **把开头的 `//` 改成 `https://`**（代码只放行 `https://` 开头的地址）
3. 在文章里加：
   ```js
   video: { type: "iframe", src: "https://player.bilibili.com/player.html?bvid=...", title: "视频标题" }
   ```

好处是视频存在对方的服务器上，**不占你仓库空间、加载也快**，还自带播放控件。

**方式 B：本地视频文件**

把 mp4 放进 `assets` 文件夹，加：

```js
video: { type: "file", src: "assets/my-video.mp4", title: "视频标题" }
```

会用浏览器原生播放器，带控制条、不会自动播放。

> 为什么优先用方式 A：GitHub 单个文件硬上限 100 MB、仓库建议 1 GB 以内，Pages 还有带宽软限制。视频文件很容易超限，push 慢、访客加载也慢。大视频传 B 站 / 腾讯视频 / YouTube 再嵌入是最省事的做法。

**也可以直接写 HTML**：`content` 是 HTML，写 `<video controls src="..."></video>` 同样能播；但用 `video` 字段能自动获得响应式容器和 16:9 比例，推荐用字段。

> 注意：本地用 `file://` 预览时，第三方嵌入可能因为域名校验加载不出来，推上线后正常；本地 mp4 不受影响。

### 换头像

把你的照片放到 `assets` 文件夹（建议正方形），然后改 `js/data.js` 里的 `avatar` 路径。现在的字母头像只是设计占位，不代表真人。

### 改配色

打开 `css/style.css`，最顶部 `:root` 里有 5 个颜色变量；`[data-theme="light"]` 是晨光主题。改这两处即可全局生效。

### 关于音乐

默认播放器里是歌单（含示例环境音），**进入网站会自动播放**；如果浏览器拦截自动播放，用户点一下页面任意位置即开始。换成你自己的音乐：后台「🎵 音乐」页上传即可（支持多首、可切换）。

> 说明：示例音轨是用 Python 的 `wave` 模块合成的几个正弦波叠加，仅用于演示播放器，不是版权音乐。



---

## 5.5 首页全屏 Hero

首页第一屏是完整的视觉区，模仿你给的参考图气质，但内容全部换成 Violet 自己的：

- **背景轮播**：4 张「赛博朋克 × 二次元童话」风格的 AI 生成图，霓虹蓝紫粉配色，和蓝发女仆角色搭配。依次是 `cyber-lake.webp`（霓虹蓝湖）、`cyber-castle.webp`（霓虹樱花城堡）、`cyber-forest.webp`（全息魔法森林）、`cyber-bloom.webp`（樱花星河镜湖，画面最开阔、留白最多的一张）。每张显示 6 秒，24 秒一轮，且显示期间缓慢放大平移（Ken Burns 动态效果）。
  - **不闪黑的原理**：由 `js/app.js` 的 `initHeroCarousel()` 控制。切换时把下一张放到最上层淡入，而旧层**保持不透明在下面兜底**，等淡入结束才撤掉旧层。所以任意时刻底下都有一张完整背景，不会露出深色底色。之前的纯 CSS 方案是「旧的先淡出、新的才淡入」，中间两层全透明就闪黑，已弃用。
  - 想改顺序或换图：在 `css/style.css` 里搜索 `.hero-bg-layer.bg-`，改对应 `background-image` 文件名。
  - 想改速度：`initHeroCarousel()` 里的 `HOLD_MS`（每张停留，默认 6000）和 `FADE_MS`（淡入时长，默认 1400，需与 CSS `.hero-bg-layer` 的 `transition` 一致）。
  - 系统开启「减少动态效果」时停止轮播，静止显示第一张。
- **角色是完整的全身立绘**，不再居中，站在**右下角、勋章的左边**：`maid-pose-1.webp`（自然站立）、`maid-pose-2.webp`（抬手打招呼）、`maid-pose-3.webp`（双手端茶盘）。三张是同一位原创蓝发女仆，动作和表情都不同，会轻轻上下浮动（呼吸感）。文字仍在左上。
  - 三张图都统一到 430×1000 的透明画布、脚底对齐、人物尺寸一致，所以切换动作时**不会位移或忽大忽小**。
  - 位置与比例在 `css/style.css` 的 `.hero-figure`（`right` / `bottom` / `height` / `aspect-ratio`）：桌面高度 `min(68vh, 620px)`、手机 `min(50vh, 420px)`，脚底贴底、头顶不碰站名。右下角那枚带旋转虚线光环的圆形霓虹**勋章**是 `.hero-medal`，中间的字母是 `.medal-core`。
- **右下角勋章**：原创装饰徽记，缓慢上下浮动、外圈光环匀速旋转。

**首页交互（点击有特效）**
- **点人物**：角色会跳一下、**切换到下一个动作状态**（站立 → 挥手 → 端茶盘，循环），同时表情也跟着变，冒出爱心粒子，气泡显示一句问候。状态会保留到下次点击。支持键盘 Tab 聚焦后按回车/空格触发。
  - 三张动作图叠放，只靠 `.is-current` 类的透明度切换；列表就是 `index.html` 里 `.hero-figure` 内的三个 `<img class="hero-pose">`，轮换逻辑在 `initHeroInteraction()` 的 `poses`。想加第 4 个动作，复制一个 `<img class="hero-pose" src="assets/xxx.webp">` 即可，但图片要处理成同样的 430×1000 透明画布才不会跳变。
- **点背景**：点击位置绽放星光粒子和一圈涟漪。
- 特效由 `js/app.js` 的 `initHeroInteraction()` 生成，粒子颜色和数量在 `burst()` 里改；气泡文字在 `lines` 数组里改。
- 系统开启「减少动态效果」时，浮动、背景缩放、轮播都会停止，静态显示第一张背景，交互特效仍可用。
- 大标题 `WELCOME`、副标题 `This is only the beginning`、黄绿色 `EXPLORE` 按钮——点按钮滚动到归档内容。
- **英文字体统一是意大利斜体（italic）衬线**：`WELCOME`、`Violet`、`This is only the beginning`、`EXPLORE`、左下角 `PROLOGUE`（原「序章」）、勋章里的 `H`、以及 `VIOLET · PERSONAL SITE` 小标。字体栈在 `css/style.css` 顶部的 `--font-italic`（Baskerville / Palatino / Georgia / Times New Roman 一路回退），各元素统一 `font-style: italic`。想换别的斜体只改这一个变量。
- 右上角斜体 `Violet` 是站名标识，左下角斜体 `PROLOGUE` 是章节感装饰（在 `index.html` 的 `hero-caption` 里改文字），右下角是人物与勋章。
- 只有主页显示 Hero；点导航去归档、分类、关于等页面时它会自动隐藏，博客功能完全保留。
- 想改成自己的：换 `assets/maid-pose-*.webp` 三个图片文件即可；想改文字，在 `index.html` 里搜索 `hero-copy`、`hero-brand`、`hero-caption`、`medal-core`。

## 5.6 二次元元素说明

本站加入了克制的 ACGN 气质，全部是装饰，不影响阅读：

- **背景**：`assets/anime-dusk.webp`，AI 生成的 anime 风格暮色屋顶场景，不是真实地点。
- **吉祥物**：右下角戴耳机的 chibi 角色，点击会冒出一句问候。图片在 `assets/chibi-mascot.webp`，是原创生成角色，**不代表真人**。首页已有大角色，所以吉祥物只在内页出现。
- **飘落花瓣**：由 `js/app.js` 的 `initAnime()` 生成 12 片纯 CSS 花瓣，不拦截点击；系统开启「减少动态效果」时会自动停止。
- **头像**：`assets/avatar-character.webp`，由你提供的第一张图片裁成方形，路径写在 `js/data.js` 的 `avatar` 字段。想换回占位图，把值改回 `assets/avatar-placeholder.svg`。
- **配色**：强调色仍是蓝色，信号色从琥珀换成了樱花粉（`#ffa8cf` / 亮色主题 `#d9557e`），在 `css/style.css` 顶部的 `--warm` 里改。

想关掉：
- 不要花瓣：删掉 `index.html` 里的 `<div class="petals" ...>` 一行即可。
- 不要吉祥物：删掉 `index.html` 里 `<button class="mascot" ...>` 整块即可。
- 换回写实背景：把 `css/style.css` 里 `.backdrop` 的第一行 `url("../assets/anime-dusk.webp")` 删掉，第二行就是备用背景。

新增了一篇带「二次元」标签的示例文章，用来演示分类和标签如何工作；换成自己的文章时删掉 `demo: true`。

---

## 6. 上传到 GitHub（你来做，照着走就行）

### 第 1 步：新建仓库

1. 登录 <https://github.com>，确认用户名是 `wangbuliang`
2. 点右上角 `+` → **New repository**
3. **Repository name 必须填：`wangbuliang.github.io`**（这是免费域名的关键）
4. Description 随便写，比如 `My personal blog`
5. 选 **Public**（免费版必须公开）
6. **不要**勾选 "Add a README file" —— 本地已经有文件了
7. 点 **Create repository**

### 第 2 步：配置 Git 身份

在 `E:\我的blog网站` 文件夹空白处右键 → **Git Bash Here**，执行：

```bash
git config --global user.name "wangbuliang"
git config --global user.email "你的GitHub注册邮箱"
```

### 第 3 步：上传文件

在同一个 Git Bash 窗口里依次执行（一行一行敲，每行执行完再敲下一行）：

```bash
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/wangbuliang/wangbuliang.github.io.git
git push -u origin main
```

第一次推送会弹出浏览器窗口让你登录 GitHub 授权，按提示完成即可。

各行含义：

- `git init` —— 把当前文件夹变成 Git 仓库
- `git add .` —— 把所有文件加入待提交清单
- `git commit -m "first commit"` —— 拍一个快照，备注写 "first commit"
- `git branch -M main` —— 把分支命名为 main
- `git remote add origin ...` —— 告诉 Git 远程仓库地址
- `git push -u origin main` —— 把快照推到 GitHub

### 第 4 步：开启 Pages

1. 打开仓库页面 → **Settings** → 左侧 **Pages**
2. Build and deployment → Source 选 **Deploy from a branch**
3. Branch 选 **main**，目录选 **/(root)** → **Save**
4. 等 1–2 分钟，访问 **<https://wangbuliang.github.io/>**

### 常见坑

- **网址不对**：仓库名必须是 `wangbuliang.github.io`，写错就会变成 `wangbuliang.github.io/仓库名/`
- **看不到文件**：确认仓库是 Public，且 `.nojekyll` 文件存在
- **改动没生效**：`Ctrl + F5` 强制刷新，或等几分钟等 CDN 缓存更新
- **推送被拒绝**：先执行 `git pull --rebase origin main`，再 `git push`
- **中文路径报错**：不用 `cd`，直接在文件夹里右键 "Git Bash Here" 最省事

---

## 6.5 让其他人评论（Giscus）

静态站本身存不了评论：GitHub Pages 只负责发文件，每个访客各看各的那一份，没有「所有人共同读写的地方」。**Giscus 借 GitHub 的 Discussions 当这个公共记事本**——访客用自己的 GitHub 账号登录留言，评论存进你仓库的 Discussions，所有人打开文章都能看到。免费、不用装服务器和数据库软件、也不影响 `wangbuliang.github.io` 域名。

**前提**：先完成第 6 节，网站已经上线（仓库存在、Pages 已开启）。

**为什么这几步必须你做**：开启 Discussions 和安装 App 都要登录你的 GitHub 账号授权，我无法代替；两个 ID 和你的仓库绑定，只有仓库建好后才能生成。

### 第 1 步：开启 Discussions

打开仓库页面 → **Settings** → **General** → 找到 **Features** → 勾选 **Discussions**。

### 第 2 步：安装 giscus App

1. 打开 <https://github.com/apps/giscus> → 点 **Install**（装过就点 **Configure**）
2. 选 **Only select repositories** → 只勾 `wangbuliang.github.io` → **Install / Save**

> 为什么：这是授权 giscus 把评论写进你仓库的 Discussions。只授权这一个仓库，权限最小、最安全。

### 第 3 步：拿到两个 ID

打开 <https://giscus.app/>，在 **Repository** 填入 `wangbuliang/wangbuliang.github.io`。页面会自动检查「仓库公开 / 已装 App / 已开 Discussions」三项，通过后：

- **Discussion category** 选一个列表里的分类（如 `Announcements`），不要选 Q&A 类型
- 页面底部会出现一段脚本，里面有 `data-repo-id="..."` 和 `data-category-id="..."`，把这两个值复制下来

### 第 4 步：填进项目并推送

打开 `js/data.js`，找到 `GISCUS`：

```js
const GISCUS = {
  repo: "wangbuliang/wangbuliang.github.io",
  repoId: "把 data-repo-id 的值粘到这里",
  category: "Announcements",   // 要与第 3 步选的分类一致
  categoryId: "把 data-category-id 的值粘到这里",
  lang: "zh-CN"
};
```

保存后在 `E:\我的blog网站` 右键 Git Bash Here，执行老三行：

```bash
git add .
git commit -m "启用评论区"
git push
```

打开任意一篇文章，滚到底部就能看到评论区。用另一个 GitHub 账号留一条言，再去仓库的 **Discussions** 标签页，能看到对应的讨论串。

### 已经替你做好的部分

| 细节 | 怎么处理 |
| --- | --- |
| 每篇文章独立评论串 | `js/app.js` 的 `mountGiscus()` 用 `data-mapping="specific"` + `data-term=文章 id`。本站是 `#/post/xxx` 哈希路由，`pathname` 恒为 `/`，若用默认的 pathname 映射，所有文章会挤在同一条讨论里 |
| 明暗主题联动 | 点右上角月亮按钮切主题时，通过 `postMessage` 的 `setConfig` 通知评论区 iframe 一起换色 |
| 只在文章页出现 | 评论区由 `render()` 在文章路由下挂载；切换文章会先清空旧 iframe，不会重复加载 |
| 懒加载 | `data-loading="lazy"`，滚到评论区才加载 |
| 还没填 ID 时 | 本地预览显示一句引导，线上静默不报错，访客不会看到技术提示 |

### 门槛与注意

- **评论者必须有 GitHub 账号**，评论公开可见；你在仓库 Discussions 后台可以删除、锁定、编辑。
- 本地用 `file://` 直接打开时评论区不会真正加载（giscus 要校验线上域名），**填完 ID 必须推上线才能测**。
- 若评论区报错，多半是：仓库没开 Discussions、App 没授权这个仓库、分类选了不支持的类型，或两个 ID 复制不全。
- 想改评论区的标题和说明文字，在 `js/app.js` 的 `views.post()`；改样式在 `css/style.css` 搜 `.comments`。

---

## 6.8 本地管理后台（推荐的日常用法）

不用手动改代码、也不用记 git 命令——双击 `start-admin.bat` 就能管理整个博客。

### 怎么启动

1. 进入 `E:\我的blog网站`，双击 **`start-admin.bat`**
2. 会自动打开浏览器进入管理界面（如果没自动打开，访问 `http://127.0.0.1:8787/`）
3. **关掉黑色命令行窗口 = 后台停止**（线上网站不受任何影响）

依赖：只需要 Python 3（你电脑上已装）。后台只监听本机 127.0.0.1，外网无法访问，没有安全问题。

### 后台能做什么

| 页面 | 功能 |
| --- | --- |
| 📝 文章管理 | 写新文章 / 编辑 / 删除；上传封面图；上传图片自动进 `assets/` 并插入正文；可挂视频 |
| 🎵 音乐 | 歌单管理：增删曲目、上下移；每首单独传音频和封面 |
| 🔗 友情链接 | 增删改右栏「我的收藏」 |
| ⚙️ 站点设置 | 站名、简介、公告、邮箱、头像路径 |
| 💬 评论管理 | 按文章查看评论；用 GitHub 账号登录后可直接回复、删除；附 Discussions 管理入口 |
| 🚀 发布上线 | 一键 `git add / commit / push`，并显示完整输出 |

### 日常三步

1. 「文章管理」里写内容 → 点 **保存到本地**
2. 「发布上线」→ 点 **🚀 保存并发布到 GitHub**（提交说明随便写句人话）
3. 等 1～2 分钟，刷新 <https://wangbuliang.github.io/>

### 注意

- 后台会整体重写 `js/data.js`；**用后台之后就别再手动改这个文件**，避免互相覆盖
- 本地预览：后台左侧「本地预览站点」（`http://127.0.0.1:8787/site/`），不用推上线就能看效果
- 提醒：`admin/` 里的文件也会随仓库公开，但它们只是界面代码；能改内容的只有你电脑上运行的后台

---

## 7. 以后每次更新文章（手动方式，备用）

不用后台时，在 `E:\我的blog网站` 右键 Git Bash Here：

```bash
git add .
git commit -m "更新文章"
git push
```

等 1–2 分钟刷新网站即可。用后台的话这三步由「🚀 保存并发布」按钮代劳。

---

## 8. 素材来源与授权

| 文件                       | 来源     | 用途    | 说明             |
| ------------------------ | ------ | ----- | -------------- |
| `cyber-lake.webp`        | AI 生成  | 首页轮播背景 1 | 霓虹蓝湖，不是真实地点 |
| `cyber-castle.webp`      | AI 生成  | 首页轮播背景 2 | 霓虹樱花城堡，不是真实地点 |
| `cyber-forest.webp`      | AI 生成  | 首页轮播背景 3 | 全息魔法森林，不是真实地点 |
| `cyber-bloom.webp`       | AI 生成  | 首页轮播背景 4 | 樱花星河镜湖，不是真实地点 |
| `moonlit-lake.webp`      | AI 生成  | 备用背景 | 清亮蓝白夜湖，不是真实地点 |
| `night-lake.webp`        | AI 生成  | 备用背景 | 深蓝夜色湖面，不是真实地点 |
| `maid-pose-1.webp`      | AI 生成 + 抠图 | 角色动作 1 | 全身蓝发女仆，原创角色，不代表真人 |
| `maid-pose-2.webp`       | 图像编辑 + 抠图 | 角色动作 2 | 同一角色挥手 + 开心笑 |
| `maid-pose-3.webp`       | 图像编辑 + 抠图 | 角色动作 3 | 同一角色端茶盘 + 温柔笑 |
| `anime-dusk.webp`        | AI 生成  | 内页背景 | anime 风格暮色场景，不是真实地点 |
| `dusk-cabin.webp`        | AI 生成  | 备用背景 | 写实暮色小屋，不是真实地点 |
| `chibi-mascot.webp`      | AI 生成 + 抠图 | 吉祥物 | 原创角色，不代表真人 |
| `music-cover.webp`       | AI 生成  | 播放器封面 | 抽象图案，不含真实专辑或人物 |
| `ambient-demo.wav`       | 本地程序生成 | 演示音轨  | 可自由替换          |
| `avatar-character.webp`  | 用户提供图片 + 抠图 | 头像 | 蓝发猫耳少女，请自行确认图片授权 |
| `avatar-placeholder.svg` | 本站设计   | 备用头像占位 | 可随时换回       |

示例文章是为了展示页面效果而写的演示内容，不代表你的真实经历；发布前请替换为真实文章。

---

## 9. 建议的学习顺序

1. 先在 `js/data.js` 里加一篇自己的文章，感受"数据 → 页面"的过程
2. 再改 `css/style.css` 顶部的颜色变量，理解 CSS 变量的作用
3. 然后练习 Git 的三行日常命令，理解 commit 和 push 的区别
4. 最后可以考虑学 Markdown 写作和静态站点生成器（Hexo / Astro），但现阶段完全不需要
