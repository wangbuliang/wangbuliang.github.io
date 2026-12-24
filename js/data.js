/* =========================================================
 * 站点配置与文章数据 —— 由统一云端管理后台自动维护
 * 手机与电脑打开同一个管理链接即可编辑，保存后直接写入本仓库；
 * 也可以手动编辑本文件（保持 JSON 格式），用后台保存时会覆盖。
 * ========================================================= */

const SITE = {
  "name": "Hamlet",
  "title": "Hamlet's Blog",
  "tagline": "悲剧式的复仇者",
  "description": "太阳都坠落了，为什么不逃跑呢？",
  "greeting": "",
  "heroSubtitle": "终将...",
  "heroLead": "亿万颗星流淌在破碎的镜子上，那是泪水划过的田园。",
  "avatar": "assets/avatar-character.webp",
  "announcement": "亿万颗太阳流淌在破碎的镜子上",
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
  "resources": [
    {
      "category": "图书",
      "name": "国家图书馆 · 读者云门户",
      "url": "http://read.nlc.cn/",
      "desc": "国家图书馆馆藏数字化资源，涵盖古籍、图书、期刊、音视频，可在线阅读。",
      "tag": "部分需读者卡"
    },
    {
      "category": "图书",
      "name": "Project Gutenberg 古登堡计划",
      "url": "https://www.gutenberg.org/",
      "desc": "7.5 万+ 公版电子书，含中文作品，可免费在线阅读或下载 EPUB。",
      "tag": "公版 · 免注册"
    },
    {
      "category": "图书",
      "name": "Standard Ebooks",
      "url": "https://standardebooks.org/",
      "desc": "对公版名著重新排版校对，提供高质量 EPUB / AZW3 免费下载。",
      "tag": "公版 · CC0"
    },
    {
      "category": "图书",
      "name": "Open Library 开放图书馆",
      "url": "https://openlibrary.org/",
      "desc": "收录数百万册书目，支持免费在线借阅与检索。",
      "tag": "需注册"
    },
    {
      "category": "图书",
      "name": "国家哲学社会科学文献中心",
      "url": "https://www.ncpssd.org/",
      "desc": "免费开放的哲学社会科学期刊、图书与学术资源平台。",
      "tag": "免费开放"
    },
    {
      "category": "短视频",
      "name": "Pexels 视频",
      "url": "https://www.pexels.com/zh-cn/videos/",
      "desc": "高清免费视频素材库，中文界面，可商用免署名。",
      "tag": "免费商用"
    },
    {
      "category": "短视频",
      "name": "Pixabay 视频",
      "url": "https://pixabay.com/zh/videos/",
      "desc": "21 万+ 免费视频片段，支持中文搜索，含 4K 素材。",
      "tag": "免费商用"
    },
    {
      "category": "短视频",
      "name": "Mixkit",
      "url": "https://mixkit.co/",
      "desc": "免费库存视频、视频模板与音效，无需注册、无需署名。",
      "tag": "免注册"
    },
    {
      "category": "短视频",
      "name": "Coverr",
      "url": "https://coverr.co/",
      "desc": "免费 4K 背景短片，适合网站封面与视频背景。",
      "tag": "免费商用"
    },
    {
      "category": "短视频",
      "name": "哔哩哔哩",
      "url": "https://www.bilibili.com/",
      "desc": "免费短视频与长视频观看学习平台，内容覆盖广泛。",
      "tag": "在线观看"
    },
    {
      "category": "音乐",
      "name": "Pixabay 音乐",
      "url": "https://pixabay.com/zh/music/",
      "desc": "免费商用 BGM 曲库，按曲风与情绪筛选，免署名。",
      "tag": "免署名"
    },
    {
      "category": "音乐",
      "name": "爱给网 · CC 配乐",
      "url": "https://www.aigei.com/music/",
      "desc": "中文站 CC 协议免费商用配乐与音效，下载前请核对单曲授权。",
      "tag": "看单曲协议"
    },
    {
      "category": "音乐",
      "name": "耳聆网",
      "url": "https://www.ear0.com/",
      "desc": "国内非营利 CC 协议音效平台，实地环境录音很有特色。",
      "tag": "CC 协议"
    },
    {
      "category": "音乐",
      "name": "Free Music Archive",
      "url": "https://freemusicarchive.org/",
      "desc": "独立音乐人社区，可按 CC 协议筛选下载 MP3。",
      "tag": "逐曲看许可"
    },
    {
      "category": "音乐",
      "name": "Musopen",
      "url": "https://musopen.org/",
      "desc": "公共领域古典音乐录音与乐谱，免费下载用于学习和创作。",
      "tag": "公版古典"
    },
    {
      "category": "图书",
      "name": "free MUSIC",
      "url": "https://music.txqq.pro/",
      "desc": "",
      "tag": ""
    },
    {
      "category": "音乐",
      "name": "音乐网",
      "url": "https://www.gequbao.com",
      "desc": "",
      "tag": ""
    },
    {
      "category": "其他",
      "name": "学习",
      "url": "https://leetcode.cn/",
      "desc": "",
      "tag": ""
    },
    {
      "category": "图书",
      "name": "deepseek",
      "url": "https://www.deepseek.com/",
      "desc": "",
      "tag": ""
    }
  ],
  "music": {
    "tracks": [
      {
        "title": "心做",
        "artist": "",
        "cover": "assets/music-cover.webp",
        "src": "assets/C40000331tag3tAfms.m4a",
        "lyrics": "[ti:心做し]\n[ar:蝶々P feat.GUMI]\n[al:]\n[length:04:58]\n\n[00:01.500] ねぇ、もしも全て投げ捨てられたら\n[00:08.130] 笑って生きることが楽になるの？\n[00:16.840] また胸が痛くなるから\n[00:21.510] もう何も言わないでよ\n\n[00:52.950] ねぇ、もしも全て忘れられたなら\n[01:04.690] 泣かないで生きることも楽になるの？\n[01:10.700] でもそんな事出来ないから\n[01:14.950] もう何も見せないでよ\n\n[01:20.670] 君にどれだけ近づいても\n[01:26.690] 僕の心臓は一つだけ\n\n[01:32.650] 酷いよ 酷いよ、\n[01:35.220] もういっそ僕の体を\n[01:38.080] 壊して 引き裂いて\n[01:41.560] 好きなようにしてよ\n[01:46.760] 叫んで 藻掻いて\n[01:49.680] 瞼を腫らしても\n[01:52.500] まだ君は僕の事を抱きしめて離さない\n[01:58.290] もういいよ\n\n[02:12.260] ねぇ、もしも僕の願いが叶うなら\n[02:18.070] 君と同じものが欲しいんだ\n[02:24.670] でも僕には存在しないから\n[02:28.940] じゃあせめて此処に来てよ\n\n[03:01.600] 君にどれだけ愛されても\n[03:09.450] 僕の心臓は一つだけ\n\n[03:15.040] やめてよ やめてよ、\n[03:18.170] 優しくしないでよ\n[03:21.090] どうしても僕には理解ができないよ\n[03:26.820] 痛いよ 痛いよ、\n[03:29.760] 言葉で教えてよ\n[03:32.900] こんなの知らないよ\n[03:36.250] 独りにしないで\n\n[03:39.180] 酷いよ 酷いよ、\n[03:42.940] もういっそ僕の体を\n[03:45.720] 壊して 引き裂いて\n[03:48.620] 好きなようにしてよ\n[03:51.530] 叫んで 藻掻いて\n[03:55.030] 瞼を腫らしても\n[03:57.790] まだ君は僕の事を抱きしめて離さない\n[04:03.530] もういいよ\n\n[04:29.510] ねぇ、もしも僕に心があるなら\n[04:36.200] どうやってそれを見つければいいの？\n[04:42.240] 少し微笑んで君が言う\n[04:46.540] 「それはね、ここにあるよ」"
      },
      {
        "title": "彼女は旅に出る",
        "artist": "鎖那",
        "cover": "assets/music-cover.webp",
        "src": "assets/彼女は旅に出る_鎖那.mp3",
        "lyrics": ""
      },
      {
        "title": "爱的魔法",
        "artist": "金莎",
        "cover": "assets/music-cover.webp",
        "src": "assets/爱的魔法-金莎_1qJHs.mp3",
        "lyrics": "[ti:爱的魔法]\n[ar:金莎]\n[al:他不爱我]\n[length:03:11]\n[00:00.00] 作曲 : 刘佳\n[00:01.00] 作词 : 金莎\n[00:12.20]\n[00:42.40] 确定\n[00:43.13] 其实还不确定\n[00:44.35] 只是四目相对有心悸\n[00:46.82] 不见你会想你\n[00:48.10] 在人群中找你\n[00:49.44] 找到后又假装不看你\n[00:51.89] 她们说\n[00:52.85] 你有点坏\n[00:54.17] 追你的女生都很伤心\n[00:56.93] 可是我\n[00:57.85] 永不会追\n[00:59.19] 我要让你忍不住动心\n[01:02.66] 要保持魅力\n[01:03.79] 忽远又忽近\n[01:05.02] 不能随意献殷勤\n[01:06.96] 要像蜜桃般甜美\n[01:08.81] 阅读更多书籍\n[01:10.08] 充实自己更完美\n[01:12.13] 不是每一次的约会\n[01:14.88] 你约我就出现\n[01:16.99] 不是每一通的电话\n[01:19.91] 你打来我都会接\n[01:22.06] 爱情不是投入越快\n[01:24.91] 就可以收获更多\n[01:27.12] 喜欢被你送到家门\n[01:30.03] 但不能请你喝咖啡\n[01:33.26]\n[01:38.28] 确定\n[01:38.94] 其实还不确定\n[01:40.12] 只是四目相对有心悸\n[01:42.68] 不见你会想你\n[01:43.91] 在人群中找你\n[01:45.18] 找到后又假装不看你\n[01:47.64] 她们说\n[01:48.66] 你有点坏\n[01:49.98] 追你的女生都很伤心\n[01:52.71] 可是我\n[01:53.57] 永不会追\n[01:55.00] 我要让你忍不住动心\n[01:58.44] 要保持魅力\n[01:59.52] 忽远又忽近\n[02:00.90] 不能随意献殷勤\n[02:02.79] 要像蜜桃般甜美\n[02:04.58] 阅读更多书籍\n[02:05.95] 充实自己更完美\n[02:07.85] 不是每一次的约会\n[02:10.67] 你约我就出现\n[02:12.86] 不是每一通的电话\n[02:15.69] 你打来我都会接\n[02:17.88] 爱情不是投入越快\n[02:20.69] 就可以收获更多\n[02:22.84] 喜欢被你送到家门\n[02:25.76] 但不能请你喝咖啡\n[02:29.18]\n[02:40.56] 其实我渴望有一天\n[02:43.32] 能够透明一些\n[02:45.45] 心意全部被你知道\n[02:48.44] 会珍惜不会骄傲\n[02:50.48] 其实我真的喜欢你\n[02:53.36] 但还没有爱上你\n[02:55.55] 希望你就是对的人\n[02:58.56] 能和我 彼此宠爱\n[03:07.21]"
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
  }
];
