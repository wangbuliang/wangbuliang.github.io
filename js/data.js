/* =========================================================
 * 站点配置与文章数据 —— 初学者主要修改这个文件就够了
 * 改完保存，刷新网页即可看到变化。
 * ========================================================= */

const SITE = {
  name: "Hamlet",
  title: "Hamlet's Blog",
  tagline: "一名正在学习网站开发的初学者",
  description: "记录学习、生活与项目的小站",
  avatar: "assets/avatar-character.webp",
  announcement: "欢迎来到 Hamlet 的小站。这里会慢慢记录网站开发的学习过程，也会写些生活随笔。",
  github: "https://github.com/wangbuliang",
  email: "hello@example.com",
  social: [
    { label: "GitHub", icon: "github", href: "https://github.com/wangbuliang" },
    { label: "邮箱", icon: "mail", href: "mailto:hello@example.com" },
    { label: "RSS", icon: "rss", href: "feed.xml" },
    { label: "站点设置", icon: "settings", href: "#/about" }
  ],
  links: [
    { name: "My GitHub", url: "https://github.com/wangbuliang", desc: "代码与项目都在这里" },
    { name: "MDN Web Docs", url: "https://developer.mozilla.org/zh-CN/", desc: "学习 Web 开发最可靠的文档" },
    { name: "GitHub Pages", url: "https://pages.github.com/", desc: "这个博客免费托管的地方" }
  ],
  music: {
    title: "暮色环境音",
    artist: "示例音轨 · 可替换",
    cover: "assets/music-cover.webp",
    src: "assets/ambient-demo.wav"
  }
};

/* 评论区配置（Giscus）—— 网站上线后按 README 6.5 节填两个 ID 即可启用
 * 评论存放在 GitHub 仓库的 Discussions 里，访客用自己的 GitHub 账号登录评论。 */
const GISCUS = {
  repo: "wangbuliang/wangbuliang.github.io",
  repoId: "",          // 从 https://giscus.app/ 生成，形如 "R_kgDO..."
  category: "Announcements",
  categoryId: "",      // 从 https://giscus.app/ 生成，形如 "DIC_kwDO..."
  lang: "zh-CN"
};

/* 示例文章：全部带有 demo: true，页面上会显示“示例”标记。
 * 等你写自己的文章时，把 demo 改成 false 或删掉这一行即可。
 * 文章可选字段 video，用来放视频，例如：
 *   video: { type: "iframe", src: "https://player.bilibili.com/player.html?bvid=...", title: "演示视频" }
 *   video: { type: "file",   src: "assets/my-video.mp4", title: "本地视频" }
 * 详见 README 第 5 节「添加视频」。 */
const POSTS = [
  {
    id: "hello-blog",
    date: "2026-12-18",
    category: "生活",
    tags: ["Life", "记录"],
    title: "我的第一篇博客",
    excerpt: "从零开始搭一个属于自己的小站，记录下每一步。",
    demo: true,
    content: `
      <p>这是我第一次真正拥有自己的博客。以前总觉得建站是一件很复杂的事，后来发现只要把问题拆开，一步一步来，其实没有想象中那么难。</p>
      <p>这个网站没有用任何框架，就是最基础的 HTML、CSS 和 JavaScript。文件放在 GitHub 上，由 GitHub Pages 免费托管，不需要自己买服务器。</p>
      <p>接下来我会慢慢把学习过程中遇到的问题写下来，既当笔记，也当作品。</p>
    `
  },
  {
    id: "anime-notes",
    date: "2026-12-10",
    category: "ACG",
    tags: ["二次元", "随想"],
    title: "学习之余看的几部动画",
    excerpt: "写代码累了就换个脑子，顺便记下一点画面上的感受。",
    demo: true,
    content: `
      <p>最近发现，看动画和写代码其实有点像：都得先被一个画面或一个问题勾住，然后才愿意慢慢往下看。</p>
      <p>喜欢那种天空画得很细的片子，云层和光都在讲故事。有时候暂停一帧，光是配色就够学半天。</p>
      <p>这个小站后来加的暮色背景和飘落的花瓣，就是从这类画面里借来的灵感。</p>
    `
  },
  {
    id: "static-site",
    date: "2026-11-20",
    category: "技术",
    tags: ["前端", "静态网站"],
    title: "用静态网站做博客的好处",
    excerpt: "不需要数据库，不需要服务器，打开浏览器就能写。",
    demo: true,
    content: `
      <p>静态网站的意思是：服务器只负责把文件原样发给浏览器，不做任何计算。对博客来说，这刚好够用。</p>
      <p>它有几个明显的好处：打开速度快、几乎没有维护成本、托管免费，而且不用担心数据库或系统漏洞。</p>
      <p>缺点是文章内容要手动改文件。对初学者来说，这反而是好事——你能清楚看到每一篇文章是怎么变成一个网页的。</p>
    `
  },
  {
    id: "frontend-day30",
    date: "2026-10-09",
    category: "学习笔记",
    tags: ["前端", "记录"],
    title: "学习前端的第 30 天",
    excerpt: "终于搞懂了 HTML、CSS 和 JavaScript 各自负责什么。",
    demo: true,
    content: `
      <p>HTML 负责结构，CSS 负责样子，JavaScript 负责交互。这句话看了很多遍，直到自己动手写了一遍才真的明白。</p>
      <p>今天把导航、搜索和主题切换都接上了。遇到最多的问题是浏览器缓存——改了文件却看不到效果，刷新一下就好了。</p>
      <p>下一步准备把文章改成用 Markdown 写，不过那需要引入构建工具，可以之后再学。</p>
    `
  },
  {
    id: "weekend-walk",
    date: "2026-09-26",
    category: "生活",
    tags: ["Life", "随笔"],
    title: "周末的一次散步",
    excerpt: "傍晚的天色很适合什么都不想，只管往前走。",
    demo: true,
    content: `
      <p>周六傍晚出门走了一圈，天边是那种说不清的蓝紫色，路灯刚亮起来。</p>
      <p>有时候不需要去很远的地方，也不需要做什么特别的事。走一走，脑子就安静下来了。</p>
      <p>回来的时候顺便想明白了一个困扰很久的 CSS 布局问题，算是意外收获。</p>
    `
  }
];
