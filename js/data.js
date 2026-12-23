/* =========================================================
 * 站点配置与文章数据 —— 由「本地管理后台」自动维护
 * 双击 start-admin.bat 即可在浏览器里管理文章、音乐与链接；
 * 也可以手动编辑本文件（保持 JSON 格式），用后台保存时会覆盖。
 * ========================================================= */

const SITE = {
  "name": "Hamlet",
  "title": "Hamlet's Blog",
  "tagline": "一名正在学习网站开发的初学者",
  "description": "记录学习、生活与项目的小站",
  "avatar": "assets/avatar-character.webp",
  "announcement": "欢迎来到 Hamlet 的小站。这里会慢慢记录网站开发的学习过程，也会写些生活随笔。",
  "github": "https://github.com/wangbuliang",
  "email": "hello@example.com",
  "social": [
    {
      "label": "GitHub",
      "icon": "github",
      "href": "https://github.com/wangbuliang"
    },
    {
      "label": "邮箱",
      "icon": "mail",
      "href": "mailto:hello@example.com"
    },
    {
      "label": "RSS",
      "icon": "rss",
      "href": "feed.xml"
    },
    {
      "label": "站点设置",
      "icon": "settings",
      "href": "#/about"
    }
  ],
  "links": [
    {
      "name": "My GitHub",
      "url": "https://github.com/wangbuliang",
      "desc": "代码与项目都在这里"
    },
    {
      "name": "MDN Web Docs",
      "url": "https://developer.mozilla.org/zh-CN/",
      "desc": "学习 Web 开发最可靠的文档"
    },
    {
      "name": "GitHub Pages",
      "url": "https://pages.github.com/",
      "desc": "这个博客免费托管的地方"
    }
  ],
  "music": {
    "tracks": [
      {
        "title": "彼女は旅に出る",
        "artist": "鎖那",
        "cover": "assets/music-cover.webp",
        "src": "assets/彼女は旅に出る_鎖那.mp3",
        "lyrics": "[00:00.00] ♪ 彼女は旅に出る ♪\n[00:08.00] 这里是逐句同步歌词示例\n[00:16.00] 播放时会自动高亮并滚动到当前句\n[00:24.00] 拖动进度条会立即跳到对应歌词\n[00:32.00] 点击任意一行也能跳转到该时间\n[00:40.00] 切换倍速后歌词依然同步\n[00:48.00] 歌词可在管理后台 · 音乐里设置\n[01:00.00] 上下滚动可自由浏览，点「回到当前」复位\n[01:15.00] ♪ 享受音乐吧 ♪"
      },
      {
        "title": "暮色环境音",
        "artist": "示例音轨 · 可替换",
        "cover": "assets/music-cover.webp",
        "src": "assets/ambient-demo.wav",
        "lyrics": "[00:00.00] ♪ 暮色环境音 ♪\n[00:05.00] 示例音轨 · 可替换\n[00:10.00] 在管理后台上传你的音乐与歌词\n[00:15.00] ♪ 20 秒后自动切到下一首 ♪"
      }
    ]
  }
};

const GISCUS = {
  "repo": "wangbuliang/wangbuliang.github.io",
  "repoId": "R_kgDOWdOF6w",
  "category": "Announcements",
  "categoryId": "DIC_kwDOWdOF684DOGb4",
  "lang": "zh-CN"
};

const POSTS = [
  {
    "id": "hello-blog",
    "date": "2026-12-18",
    "category": "生活",
    "tags": [
      "Life",
      "记录"
    ],
    "title": "我的第一篇博客",
    "excerpt": "从零开始搭一个属于自己的小站，记录下每一步。",
    "demo": true,
    "content": "\n      <p>这是我第一次真正拥有自己的博客。以前总觉得建站是一件很复杂的事，后来发现只要把问题拆开，一步一步来，其实没有想象中那么难。</p>\n      <p>这个网站没有用任何框架，就是最基础的 HTML、CSS 和 JavaScript。文件放在 GitHub 上，由 GitHub Pages 免费托管，不需要自己买服务器。</p>\n      <p>接下来我会慢慢把学习过程中遇到的问题写下来，既当笔记，也当作品。</p>\n    ",
    "cover": "assets/cover-hello.webp"
  },
  {
    "id": "anime-notes",
    "date": "2026-12-10",
    "category": "ACG",
    "tags": [
      "二次元",
      "随想"
    ],
    "title": "学习之余看的几部动画",
    "excerpt": "写代码累了就换个脑子，顺便记下一点画面上的感受。",
    "demo": true,
    "content": "\n      <p>最近发现，看动画和写代码其实有点像：都得先被一个画面或一个问题勾住，然后才愿意慢慢往下看。</p>\n      <p>喜欢那种天空画得很细的片子，云层和光都在讲故事。有时候暂停一帧，光是配色就够学半天。</p>\n      <p>这个小站后来加的暮色背景和飘落的花瓣，就是从这类画面里借来的灵感。</p>\n    ",
    "cover": "assets/cover-anime.webp"
  },
  {
    "id": "static-site",
    "date": "2026-11-20",
    "category": "技术",
    "tags": [
      "前端",
      "静态网站"
    ],
    "title": "用静态网站做博客的好处",
    "excerpt": "不需要数据库，不需要服务器，打开浏览器就能写。",
    "demo": true,
    "content": "\n      <p>静态网站的意思是：服务器只负责把文件原样发给浏览器，不做任何计算。对博客来说，这刚好够用。</p>\n      <p>它有几个明显的好处：打开速度快、几乎没有维护成本、托管免费，而且不用担心数据库或系统漏洞。</p>\n      <p>缺点是文章内容要手动改文件。对初学者来说，这反而是好事——你能清楚看到每一篇文章是怎么变成一个网页的。</p>\n    ",
    "cover": "assets/cover-static.webp"
  },
  {
    "id": "frontend-day30",
    "date": "2026-10-09",
    "category": "学习笔记",
    "tags": [
      "前端",
      "记录"
    ],
    "title": "学习前端的第 30 天",
    "excerpt": "终于搞懂了 HTML、CSS 和 JavaScript 各自负责什么。",
    "demo": true,
    "content": "\n      <p>HTML 负责结构，CSS 负责样子，JavaScript 负责交互。这句话看了很多遍，直到自己动手写了一遍才真的明白。</p>\n      <p>今天把导航、搜索和主题切换都接上了。遇到最多的问题是浏览器缓存——改了文件却看不到效果，刷新一下就好了。</p>\n      <p>下一步准备把文章改成用 Markdown 写，不过那需要引入构建工具，可以之后再学。</p>\n    ",
    "cover": "assets/cover-frontend.webp"
  },
  {
    "id": "weekend-walk",
    "date": "2026-09-26",
    "category": "生活",
    "tags": [
      "Life",
      "随笔"
    ],
    "title": "周末的一次散步",
    "excerpt": "傍晚的天色很适合什么都不想，只管往前走。",
    "demo": true,
    "content": "\n      <p>周六傍晚出门走了一圈，天边是那种说不清的蓝紫色，路灯刚亮起来。</p>\n      <p>有时候不需要去很远的地方，也不需要做什么特别的事。走一走，脑子就安静下来了。</p>\n      <p>回来的时候顺便想明白了一个困扰很久的 CSS 布局问题，算是意外收获。</p>\n    ",
    "cover": "assets/cover-walk.webp"
  }
];
