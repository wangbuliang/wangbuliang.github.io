/* =========================================================
 * Hamlet's Blog —— 渲染与交互
 * 数据来自 data.js；这个文件负责把数据变成页面。
 * ========================================================= */

(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const content = $("#content");
  const sortedPosts = [...POSTS].sort((a, b) => b.date.localeCompare(a.date));
  const byId = (id) => POSTS.find((p) => p.id === id);

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  const ICONS = {
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 0 0-3 18.5c.5.1.7-.2.7-.5v-1.8c-2.7.6-3.3-1.2-3.3-1.2-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.2-4.5-1.1-4.5-4.9 0-1.1.4-2 1-2.7-.1-.2-.4-1.2.1-2.6 0 0 .8-.3 2.7 1a9.3 9.3 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.6.6.7 1 1.6 1 2.7 0 3.8-2.3 4.7-4.5 4.9.4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A9.5 9.5 0 0 0 12 2.5Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/></svg>',
    rss: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9M4 5a15 15 0 0 1 15 15"/><circle cx="5" cy="19" r="1" fill="currentColor" stroke="none"/></svg>',
    settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/></svg>'
  };

  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  /* ---------- 外壳初始化 ---------- */
  function initShell() {
    const initial = (SITE.name || "H").trim().slice(0, 1).toUpperCase();
    $("#avatar").src = SITE.avatar;
    $("#avatar").alt = (SITE.name || "站主") + " 的头像";
    $("#profileName").textContent = SITE.name;
    $("#profileTagline").textContent = SITE.tagline;
    $("#announcementText").textContent = SITE.announcement;
    $("#year").textContent = new Date().getFullYear();
    document.title = SITE.title;
    const setText = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
    setText("#brandName", SITE.title || SITE.name);
    setText("#brandMark", initial);
    setText("#heroBrand", SITE.name);
    setText("#medalCore", initial);
    setText("#footerName", SITE.name);
    setText("#mascotBubble", (SITE.heroSubtitle || "欢迎来到我的小站") + "！");
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = SITE.description || "";

    $("#socialRow").innerHTML = SITE.social.map((s) =>
      `<a href="${esc(s.href)}" data-icon="${esc(s.icon)}" aria-label="${esc(s.label)}" title="${esc(s.label)}"${s.href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${ICONS[s.icon] || ICONS.rss}</a>`
    ).join("");

    const music = SITE.music || {};
    if (music.cover) $("#musicCover").src = music.cover;
    if (music.title) $("#musicTitle").textContent = music.title;
    if (music.artist) $("#musicArtist").textContent = music.artist;

    if (localStorage.getItem("hamlet-ann-dismissed") === "1") {
      $("#announcementCard").style.display = "none";
    }
    $("#dismissAnnouncement").addEventListener("click", () => {
      $("#announcementCard").style.display = "none";
      localStorage.setItem("hamlet-ann-dismissed", "1");
      toast("公告已关闭，刷新后依然生效");
    });

    const savedTheme = localStorage.getItem("hamlet-theme") || "dark";
    document.documentElement.dataset.theme = savedTheme;
    $("#themeBtn").addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("hamlet-theme", next);
      toast(next === "dark" ? "已切换到暮色主题" : "已切换到晨光主题");
    });

    $("#githubBtn").href = SITE.github;

    $("#navToggle").addEventListener("click", (e) => {
      const list = $("#navList");
      const open = list.classList.toggle("open");
      e.currentTarget.setAttribute("aria-expanded", String(open));
    });
    document.querySelectorAll(".nav-parent").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const parent = btn.closest(".has-drop");
        const open = parent.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(open));
      });
    });
  }

  /* ---------- 通用小块 ---------- */
  /* 文章视频：支持第三方嵌入地址或本地 mp4。
   * 只允许 https:// 外链和 assets/ 本地文件，避免贴进不安全的地址。 */
  function videoBlock(v) {
    if (!v || !v.src) return "";
    const safe = /^https:\/\//i.test(v.src) || /^assets\//i.test(v.src);
    if (!safe) return "";
    const src = esc(v.src);
    const title = esc(v.title || "文章视频");
    const caption = `<figcaption>${title}</figcaption>`;
    if (v.type === "file" || /\.(mp4|webm|ogg)(\?|$)/i.test(v.src)) {
      return `<figure class="video-block"><video controls preload="metadata" playsinline><source src="${src}" type="video/mp4">你的浏览器不支持视频播放。</video>${caption}</figure>`;
    }
    return `<figure class="video-block"><div class="video-frame"><iframe src="${src}" title="${title}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${caption}</figure>`;
  }

  function chips(activeType, activeValue) {
    const counts = {};
    POSTS.forEach((p) => { counts[p.category] = (counts[p.category] || 0) + 1; });
    const cats = Object.keys(counts).sort();
    return `
      <div class="chips" aria-label="分类筛选">
        <a class="chip ${!activeType ? "active" : ""}" href="#/archive">归档</a>
        <a class="chip ${activeType === "category" && activeValue === "all" ? "active" : ""}" href="#/category/全部">全部</a>
        ${cats.map((c) => `<a class="chip ${activeType === "category" && activeValue === c ? "active" : ""}" href="#/category/${encodeURIComponent(c)}">${esc(c)} <span class="count">${counts[c]}</span></a>`).join("")}
      </div>`;
  }

  function postList(posts) {
    if (!posts.length) return '<p class="empty">这里还没有文章，去 data.js 添加一篇吧。</p>';
    const groups = {};
    posts.forEach((p) => {
      const y = p.date.slice(0, 4);
      (groups[y] = groups[y] || []).push(p);
    });
    return Object.keys(groups).sort().reverse().map((year) => `
      <div class="year-block">
        <div class="year-head"><strong>${year}</strong><span>${groups[year].length} 篇文章</span></div>
        <div class="timeline">
          ${groups[year].map((p) => `
            <article class="timeline-item">
              <time datetime="${esc(p.date)}">${p.date.slice(5).replace("-", "-")}</time>
              <a class="post-title" href="#/post/${encodeURIComponent(p.id)}">${esc(p.title)}${p.demo ? '<span class="demo-badge">示例</span>' : ""}</a>
              <div class="post-tags">${p.tags.map((t) => `<span>#${esc(t)}</span>`).join("")}</div>
            </article>`).join("")}
        </div>
      </div>`).join("");
  }

  function viewHead(title, meta) {
    return `<div class="view-head"><h1>${esc(title)}</h1><span class="meta">${esc(meta)}</span></div>`;
  }

  /* ---------- 各视图 ---------- */
  const views = {
    home() {
      const latest = sortedPosts.slice(0, 3);
      return `
        <section class="card">
          ${viewHead(SITE.greeting || ("你好，我是 " + SITE.name), SITE.heroSubtitle || "欢迎来到我的小站")}
          <p class="view-lead">${esc(SITE.description)}${SITE.heroLead ? "。" + esc(SITE.heroLead) : ""}</p>
          <div class="chips">
            <a class="chip" href="#/archive">浏览全部归档</a>
            <a class="chip" href="#/about">关于这个站</a>
          </div>
          <h2 style="font-size:15px;margin:8px 0 12px">最近文章</h2>
          <div class="entry-list">
            ${latest.map((p) => `<a class="entry" href="#/post/${encodeURIComponent(p.id)}">${p.cover ? `<img class="entry-cover" src="${esc(p.cover)}" alt="" loading="lazy">` : ""}<h3>${esc(p.title)}${p.demo ? '<span class="demo-badge">示例</span>' : ""}</h3><p>${esc(p.excerpt)}</p><span class="entry-meta">${esc(p.date)} · ${esc(p.category)}</span></a>`).join("")}
          </div>
        </section>`;
    },

    archive() {
      return `
        <section class="card">
          <div class="breadcrumb"><a href="#/home">首页</a><span>/</span><strong>归档</strong></div>
          <div class="breadcrumb"><span>分类 /</span><strong>全部</strong></div>
          ${chips()}
          ${postList(sortedPosts)}
        </section>`;
    },

    category(name) {
      const posts = name === "全部" ? sortedPosts : sortedPosts.filter((p) => p.category === name);
      return `
        <section class="card">
          <div class="breadcrumb"><a href="#/home">首页</a><span>/</span><strong>分类</strong></div>
          ${chips("category", name)}
          ${viewHead(name, `${posts.length} 篇文章`)}
          ${postList(posts)}
        </section>`;
    },

    tag(name) {
      const posts = sortedPosts.filter((p) => p.tags.includes(name));
      return `
        <section class="card">
          <div class="breadcrumb"><a href="#/home">首页</a><span>/</span><strong>标签</strong></div>
          ${viewHead("#" + name, `${posts.length} 篇文章`)}
          ${postList(posts)}
        </section>`;
    },

    categories() {
      const counts = {};
      POSTS.forEach((p) => { counts[p.category] = (counts[p.category] || 0) + 1; });
      return `
        <section class="card">
          ${viewHead("分类", Object.keys(counts).length + " 个分类")}
          <p class="view-lead">按主题浏览文章。</p>
          <div class="entry-list">
            ${Object.keys(counts).sort().map((c) => `<a class="entry" href="#/category/${encodeURIComponent(c)}"><h3>${esc(c)}</h3><p>${counts[c]} 篇文章</p></a>`).join("")}
          </div>
        </section>`;
    },

    tags() {
      const counts = {};
      POSTS.forEach((p) => p.tags.forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
      return `
        <section class="card">
          ${viewHead("标签", Object.keys(counts).length + " 个标签")}
          <div class="chips">
            ${Object.keys(counts).sort().map((t) => `<a class="chip" href="#/tag/${encodeURIComponent(t)}">#${esc(t)} <span class="count">${counts[t]}</span></a>`).join("")}
          </div>
        </section>`;
    },

    post(id) {
      const p = byId(id);
      if (!p) return `<section class="card">${viewHead("文章不存在", "404")}<p class="view-lead">没有找到这篇文章，<a href="#/archive">返回归档</a>。</p></section>`;
      return `
        <article class="card article">
          <a class="back-link" href="#/archive">← 返回归档</a>
          ${p.cover ? `<img class="article-cover" src="${esc(p.cover)}" alt="${esc(p.title)}的封面图">` : ""}
          <h1>${esc(p.title)}${p.demo ? '<span class="demo-badge">示例</span>' : ""}</h1>
          <div class="article-meta">
            <time datetime="${esc(p.date)}">${esc(p.date)}</time>
            <span>${esc(p.category)}</span>
            ${p.tags.map((t) => `<a href="#/tag/${encodeURIComponent(t)}">#${esc(t)}</a>`).join("")}
          </div>
          ${p.content}
          ${videoBlock(p.video)}
        </article>
        <section class="card comments" aria-labelledby="commentsTitle">
          <h2 id="commentsTitle">评论</h2>
          <p class="comments-note">评论对所有访客公开可见，由本站服务端同步保存到本仓库的 GitHub Discussions 里。</p>
          <div id="commentsList" class="comments-list"></div>
          <form id="commentForm" class="comment-form">
            <input id="commentAuthor" type="text" maxlength="24" placeholder="你的昵称" autocomplete="nickname" required>
            <textarea id="commentText" rows="3" maxlength="1500" placeholder="写下你的想法…" required></textarea>
            <div class="comment-form-actions">
              <button type="submit" id="commentSubmit">发表评论</button>
            </div>
            <p class="comment-status" id="commentStatus"></p>
          </form>
          <div class="comments-fallback" id="giscusFallback">
            <a href="https://github.com/wangbuliang/wangbuliang.github.io/discussions" target="_blank" rel="noopener">在 GitHub Discussions 查看 ↗</a>
          </div>
        </section>`;
    },

    about() {
      return `
        <section class="card">
          ${viewHead("关于", "About")}
          <dl class="info-grid">
            <div class="info-row"><dt>名字</dt><dd>${esc(SITE.name)}</dd></div>
            <div class="info-row"><dt>身份</dt><dd>${esc(SITE.tagline)}</dd></div>
            <div class="info-row"><dt>这个站</dt><dd>${esc(SITE.description)}</dd></div>
            ${SITE.email ? `<div class="info-row"><dt>邮箱</dt><dd><a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a></dd></div>` : ""}
            ${SITE.github ? `<div class="info-row"><dt>GitHub</dt><dd><a href="${esc(SITE.github)}" target="_blank" rel="noopener">${esc(SITE.github)}</a></dd></div>` : ""}
          </dl>
        </section>`;
    },

    links() {
      return `
        <section class="card">
          ${viewHead("链接", "Links")}
          <div class="entry-list">
            ${SITE.links.map((l) => `<a class="entry" href="${esc(l.url)}" target="_blank" rel="noopener"><h3>${esc(l.name)} ↗</h3><p>${esc(l.desc)}</p></a>`).join("")}
          </div>
        </section>`;
    },

    resources() {
      const list = (SITE.resources || []).filter((r) => r && r.name && r.url);
      const cats = [...new Set(list.map((r) => r.category || "其他"))];
      const blocks = cats.map((cat) => {
        const items = list.filter((r) => (r.category || "其他") === cat);
        return `<div class="resource-group">
          <h3 class="resource-group-title">${esc(cat)} <span class="muted">${items.length} 个</span></h3>
          <div class="resource-grid">${items.map((r) => `
            <a class="resource-card" href="${esc(r.url)}" target="_blank" rel="noopener">
              <div class="resource-card-top">
                <span class="resource-cat">${esc(cat)}</span>
                <span class="resource-arrow" aria-hidden="true">↗</span>
              </div>
              <h4>${esc(r.name)}</h4>
              <p>${esc(r.desc || "")}</p>
              ${r.tag ? `<span class="resource-tag">${esc(r.tag)}</span>` : ""}
            </a>`).join("")}</div>
        </div>`;
      }).join("");
      return `
        <section class="card">
          ${viewHead("免费资源", "图书 · 短视频 · 音乐")}
          <p class="view-lead">整理了一批正版免费的图书、短视频与音乐站点，点卡片直接打开。你也可以到管理后台「资源库」里自己增删。</p>
          ${blocks || '<p class="empty">还没有资源，去管理后台「资源库」添加吧。</p>'}
          <p class="comments-note">温馨提示：各站授权条款不同，商用前请核对原站许可说明；本站仅提供导航，不托管第三方内容。</p>
        </section>`;
    },

    updates() {
      return `
        <section class="card">
          ${viewHead("最新动态", "Updates")}
          <div class="timeline">
            ${sortedPosts.slice(0, 8).map((p) => `
              <article class="timeline-item">
                <time datetime="${esc(p.date)}">${esc(p.date.slice(5))}</time>
                <a class="post-title" href="#/post/${encodeURIComponent(p.id)}">发布了《${esc(p.title)}》</a>
                <div class="post-tags"><span>${esc(p.category)}</span></div>
              </article>`).join("")}
          </div>
        </section>`;
    },

    favorites() {
      const favs = sortedPosts.filter((p) => p.favorite);
      return `
        <section class="card">
          ${viewHead("收藏", "Favorites")}
          ${favs.length ? `<div class="entry-list">${favs.map((p) => `<a class="entry" href="#/post/${encodeURIComponent(p.id)}">${p.cover ? `<img class="entry-cover" src="${esc(p.cover)}" alt="" loading="lazy">` : ""}<h3>${esc(p.title)}</h3><p>${esc(p.excerpt)}</p></a>`).join("")}</div>` : '<p class="empty">还没有收藏的文章。在 data.js 里给文章加上 favorite: true 就会出现在这里。</p>'}
        </section>`;
    }
  };

  /* ---------- 路由 ---------- */
  function render() {
    const hash = decodeURIComponent(location.hash.replace(/^#\/?/, "")) || "home";
    const [name, param] = hash.split("/");
    const fn = views[name] || views.archive;
    content.innerHTML = fn(param || "");
    $("#hero").hidden = name !== "home";
    document.body.classList.toggle("is-home", name === "home");
    document.querySelectorAll(".nav-list a").forEach((a) => {
      const target = a.getAttribute("href").replace("#/", "").split("/")[0];
      a.classList.toggle("is-active", target === name);
    });
    $("#navList").classList.remove("open");
    $("#navToggle").setAttribute("aria-expanded", "false");
    window.scrollTo({ top: 0, behavior: "instant" });
    if (name === "post") mountComments(param || "");
  }

  /* ---------- 评论（服务端代理 GitHub Discussions，不依赖 giscus.app） ---------- */
  const COMMENTS_API = "https://hamlet-blog-admin.app.workbuddy.host";
  const COMMENTS_SHARE = "3TFT6JP7OQ";
  let currentPostId = "";

  const commentsUrl = (path) =>
    COMMENTS_API + path + (path.includes("?") ? "&" : "?") + "sharecode=" + COMMENTS_SHARE;

  function renderCommentsList(list) {
    const box = $("#commentsList");
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<p class="comments-empty">还没有评论，来抢沙发吧～</p>';
      return;
    }
    box.innerHTML = list.map((c) => {
      const initial = esc((c.author || "?").trim().slice(0, 1).toUpperCase());
      const date = c.createdAt
        ? new Date(c.createdAt).toLocaleString("zh-CN", { hour12: false })
        : "";
      return `<div class="comment-item">
        <div class="comment-avatar">${initial}</div>
        <div class="comment-body">
          <div class="comment-meta"><strong>${esc(c.author)}</strong><span>${esc(date)}</span></div>
          <div class="comment-text">${esc(c.text)}</div>
        </div>
      </div>`;
    }).join("");
  }

  async function loadComments(postId) {
    const box = $("#commentsList");
    if (!box) return;
    box.innerHTML = '<p class="comments-hint">评论加载中…</p>';
    try {
      const r = await fetch(
        commentsUrl("/api/comments?post=" + encodeURIComponent(postId)),
        { cache: "no-store" }
      );
      const d = await r.json();
      if (!r.ok || d.ok === false) throw new Error(d.error || "加载失败");
      renderCommentsList(d.comments || []);
      const link = $("#giscusFallback a");
      if (link && d.discussionUrl) link.href = d.discussionUrl;
    } catch (e) {
      box.innerHTML = '<p class="comments-hint">评论暂时加载失败：' + esc(e.message) +
        ' <button type="button" id="commentsRetry">重试</button></p>';
    }
  }

  function mountComments(postId) {
    currentPostId = postId;
    loadComments(postId);
  }

  document.addEventListener("submit", async (e) => {
    if (!e.target.matches("#commentForm")) return;
    e.preventDefault();
    const author = $("#commentAuthor").value.trim();
    const text = $("#commentText").value.trim();
    const status = $("#commentStatus");
    const btn = $("#commentSubmit");
    if (!author || !text) { status.textContent = "请填写昵称和评论内容"; return; }
    btn.disabled = true;
    status.textContent = "发表中…";
    try {
      const r = await fetch(commentsUrl("/api/comments"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ post: currentPostId, author, body: text })
      });
      const d = await r.json();
      if (!r.ok || d.ok === false) throw new Error(d.error || "发表失败");
      $("#commentText").value = "";
      status.textContent = "评论已发布 ✔";
      loadComments(currentPostId);
    } catch (err) {
      status.textContent = "发表失败：" + err.message;
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------- 右栏：统计 / 动态 / 日历 ---------- */
  function daysBetween(a, b) {
    return Math.round((new Date(b) - new Date(a)) / 86400000);
  }

  function renderStats() {
    const cats = new Set(POSTS.map((p) => p.category)).size;
    const tags = new Set(POSTS.flatMap((p) => p.tags)).size;
    const first = [...POSTS].sort((a, b) => a.date.localeCompare(b.date))[0];
    const last = sortedPosts[0];
    const items = [
      [POSTS.length, "篇文章"],
      [cats, "个分类"],
      [tags, "个标签"],
      [daysBetween(first.date, new Date().toISOString().slice(0, 10)), "记录天数"],
      [daysBetween(last.date, new Date().toISOString().slice(0, 10)), "天前更新"],
      ["待接入", "阅读统计"]
    ];
    $("#stats").innerHTML = items.map(([v, l]) => `<div class="stat"><span class="stat-value">${esc(v)}</span><span class="stat-label">${esc(l)}</span></div>`).join("");
  }

  function renderUpdates() {
    $("#updates").innerHTML = sortedPosts.slice(0, 3).map((p) => `
      <div class="update">
        <div><time datetime="${esc(p.date)}">${esc(p.date)}</time><a href="#/post/${encodeURIComponent(p.id)}">发布了《${esc(p.title)}》</a></div>
      </div>`).join("");
  }

  let calCursor = new Date();
  function renderCalendar() {
    const y = calCursor.getFullYear();
    const m = calCursor.getMonth();
    $("#calTitle").textContent = `${y}年${m + 1}月`;
    const marked = new Set(POSTS.map((p) => p.date));
    const today = new Date().toISOString().slice(0, 10);
    const firstDay = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    let html = ["日", "一", "二", "三", "四", "五", "六"].map((d) => `<span class="cal-dow">${d}</span>`).join("");
    for (let i = 0; i < firstDay; i++) html += '<span class="cal-day blank"></span>';
    for (let d = 1; d <= days; d++) {
      const date = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const cls = ["cal-day", date === today ? "today" : "", marked.has(date) ? "has-post" : ""].filter(Boolean).join(" ");
      html += `<span class="${cls}" title="${date}">${d}</span>`;
    }
    $("#calendar").innerHTML = html;
  }

  /* ---------- 搜索 ---------- */
  function initSearch() {
    const overlay = $("#searchOverlay");
    const input = $("#searchInput");
    const results = $("#searchResults");

    function draw(q) {
      if (!q.trim()) {
        results.innerHTML = '<p class="empty">输入关键词试试，例如「前端」「生活」。</p>';
        return;
      }
      const key = q.trim().toLowerCase();
      const hit = sortedPosts.filter((p) =>
        [p.title, p.category, p.excerpt, ...p.tags].join(" ").toLowerCase().includes(key)
      );
      results.innerHTML = hit.length ? hit.map((p) => `
        <a class="entry" href="#/post/${encodeURIComponent(p.id)}">
          ${p.cover ? `<img class="entry-cover" src="${esc(p.cover)}" alt="" loading="lazy">` : ""}
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.excerpt)}</p>
          <span class="entry-meta">${esc(p.date)} · ${esc(p.category)} ${p.tags.map((t) => "#" + esc(t)).join(" ")}</span>
        </a>`).join("") : '<p class="empty">没有找到相关文章。</p>';
    }

    function open() {
      overlay.hidden = false;
      input.value = "";
      draw("");
      setTimeout(() => input.focus(), 0);
    }
    function close() { overlay.hidden = true; }

    $("#searchBtn").addEventListener("click", open);
    $("#closeSearch").addEventListener("click", close);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
    input.addEventListener("input", () => draw(input.value));
    results.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName) && overlay.hidden) {
        e.preventDefault(); open();
      }
      if (e.key === "Escape") {
        if (!overlay.hidden) close();
        $("#navList").classList.remove("open");
      }
    });
  }

  /* ---------- 音乐播放器（不自动播放） ---------- */
  function initPlayer() {
    const audio = $("#audio");
    const btn = $("#playBtn");
    const cover = $("#musicCover");
    const seek = $("#playerSeek");
    const cur = $("#playerCurrent");
    const dur = $("#playerDuration");
    const listEl = $("#trackList");
    const speedBtn = $("#speedBtn");
    const lyricsToggle = $("#lyricsToggle");
    const lyricsBox = $("#lyricsBox");
    const lyricsScroll = $("#lyricsScroll");
    const lyricsLocate = $("#lyricsLocate");
    const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

    /* 歌单：music.tracks 数组；兼容旧的单曲格式 */
    const music = SITE.music || {};
    const tracks = (Array.isArray(music.tracks) ? music.tracks : (music.src ? [music] : []))
      .filter((t) => t && t.src);
    let idx = 0;
    let lyricsLines = [];
    let lyricEls = [];
    let lineCenters = [];
    let activeLine = -1;
    let rateIdx = 2;
    let userScrollUntil = 0;
    let seeking = false;
    let rafId = 0;
    let programmaticTop = -1;
    let programmaticUntil = 0;

    const fmt = (s) => {
      if (!isFinite(s)) return "0:00";
      return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    };
    const store = {
      get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
      set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
      del(k) { try { localStorage.removeItem(k); } catch (_) {} }
    };

    /* 解析 LRC：[mm:ss.xx]歌词，支持一行多时间戳 */
    function parseLRC(text) {
      const lines = [];
      (text || "").split(/\r?\n/).forEach((raw) => {
        const tags = [...raw.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
        if (!tags.length) return;
        const content = raw.replace(/\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/g, "").trim();
        if (!content) return;
        tags.forEach((m) => {
          const frac = m[3] ? Number(m[3]) / Math.pow(10, m[3].length) : 0;
          lines.push({ t: Number(m[1]) * 60 + Number(m[2]) + frac, text: content });
        });
      });
      return lines.sort((a, b) => a.t - b.t);
    }

    function paintSeek() {
      const ratio = audio.duration ? Math.min(1, audio.currentTime / audio.duration) : 0;
      seek.value = String(Math.round(ratio * 1000));
      seek.style.setProperty("--progress", (ratio * 100).toFixed(1) + "%");
    }

    function paintSpeed() {
      const rate = SPEEDS[rateIdx];
      audio.playbackRate = rate;
      speedBtn.textContent = (rate === 1 ? "1" : String(rate)) + "×";
      speedBtn.title = "当前播放速度 " + rate + "×，点击切换";
    }

    /* 歌词只由管理后台写入 js/data.js；访客端仅展示与跳转 */
    function renderLyrics() {
      const t = tracks[idx];
      const text = t && t.lyrics ? t.lyrics : "";
      lyricsLines = parseLRC(text);
      activeLine = -1;
      lyricEls = [];
      lineCenters = [];
      userScrollUntil = 0;
      lyricsLocate.hidden = true;
      if (!lyricsLines.length) {
        lyricsScroll.innerHTML = '<div class="lyrics-empty">暂无歌词，可到「管理后台 · 音乐」里为这首歌添加 LRC 歌词</div>';
        return;
      }
      lyricsScroll.innerHTML = lyricsLines.map((l, i) =>
        `<div class="lyric-line" data-i="${i}" data-t="${l.t}">${esc(l.text)}</div>`).join("");
      lyricEls = Array.from(lyricsScroll.querySelectorAll(".lyric-line"));
      lyricEls.forEach((el) => el.addEventListener("click", () => {
        const t = Number(el.dataset.t);
        audio.currentTime = t;
        seeking = false;
        cur.textContent = fmt(t);
        paintSeek();
        userScrollUntil = 0;
        lyricsLocate.hidden = true;
        measureLyrics();
        syncLyrics(t, true);
      }));
      measureLyrics();
      syncLyrics(audio.currentTime, true);
    }

    /* 缓存每行居中时的 scrollTop，避免逐帧读取布局 */
    function measureLyrics() {
      lineCenters = lyricEls.map((el) =>
        Math.max(0, el.offsetTop - (lyricsScroll.clientHeight - el.offsetHeight) / 2));
    }

    function applyScroll(top) {
      const max = Math.max(0, lyricsScroll.scrollHeight - lyricsScroll.clientHeight);
      const clamped = Math.min(max, Math.max(0, top));
      programmaticTop = clamped;
      programmaticUntil = Date.now() + 140;
      lyricsScroll.scrollTop = clamped;
    }

    /* 网易云式同步：当前行高亮，并在两句之间平滑滚动到视觉中心 */
    function syncLyrics(now, immediate) {
      if (!lyricsLines.length) return;
      let found = -1;
      for (let i = 0; i < lyricsLines.length; i++) {
        if (lyricsLines[i].t <= now + 0.06) found = i;
        else break;
      }
      if (found !== activeLine || immediate) {
        activeLine = found;
        lyricEls.forEach((el, i) => {
          el.classList.toggle("active", i === found);
          el.classList.toggle("near", Math.abs(i - found) === 1);
        });
      }
      if (Date.now() < userScrollUntil) return;

      const curIdx = Math.max(0, found);
      const start = lineCenters[curIdx] || 0;
      let target = start;
      const nextIdx = curIdx + 1;
      if (!immediate && nextIdx < lyricsLines.length) {
        const t0 = lyricsLines[curIdx].t;
        const t1 = lyricsLines[nextIdx].t;
        if (t1 > t0) {
          const p = Math.min(1, Math.max(0, (now - t0) / (t1 - t0)));
          const eased = p * p * (3 - 2 * p);
          target = start + ((lineCenters[nextIdx] || start) - start) * eased;
        }
      }
      applyScroll(target);
    }

    function paint() {
      const playing = !audio.paused;
      btn.innerHTML = playing
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5Z"/></svg>';
      btn.setAttribute("aria-label", playing ? "暂停音乐" : "播放音乐");
      cover.classList.toggle("spinning", playing);
    }

    function renderList() {
      listEl.innerHTML = tracks.map((t, i) => `
        <li class="track-item${i === idx ? " current" : ""}" data-i="${i}">
          <span class="track-no">${i + 1}</span>
          <span class="track-name">${esc(t.title || "未命名")}</span>
          <span class="track-who">${esc(t.artist || "")}</span>
        </li>`).join("");
      listEl.querySelectorAll(".track-item").forEach((el) =>
        el.addEventListener("click", () => load(+el.dataset.i, true)));
    }

    function markCurrent() {
      listEl.querySelectorAll(".track-item").forEach((el) =>
        el.classList.toggle("current", +el.dataset.i === idx));
    }

    function load(i, autoplay) {
      if (!tracks.length) return;
      idx = (i + tracks.length) % tracks.length;
      const t = tracks[idx];
      audio.src = t.src;
      cover.src = t.cover || "assets/music-cover.webp";
      $("#musicTitle").textContent = t.title || "未命名";
      $("#musicArtist").textContent = t.artist || "";
      dur.textContent = "0:00";
      cur.textContent = "0:00";
      seeking = false;
      paintSeek();
      paintSpeed();
      renderLyrics();
      markCurrent();
      if (autoplay) {
        audio.play().then(paint).catch(() => toast("音频加载失败，请检查音乐文件路径"));
      } else {
        paint();
      }
    }

    btn.addEventListener("click", () => {
      if (audio.paused) {
        audio.play().then(paint).catch(() => toast("音频加载失败，请检查音乐文件路径"));
      } else {
        audio.pause();
        paint();
      }
    });

    $("#prevBtn").addEventListener("click", () => load(idx - 1, !audio.paused));
    $("#nextBtn").addEventListener("click", () => load(idx + 1, !audio.paused));

    /* 拖动进度条调整播放位置，歌词立即同步跳转 */
    seek.addEventListener("input", () => {
      if (!isFinite(audio.duration) || audio.duration <= 0) return;
      seeking = true;
      const t = (Number(seek.value) / 1000) * audio.duration;
      audio.currentTime = t;
      cur.textContent = fmt(t);
      seek.style.setProperty("--progress", (Number(seek.value) / 10).toFixed(1) + "%");
      userScrollUntil = 0;
      lyricsLocate.hidden = true;
      syncLyrics(t, true);
    });
    const endSeek = () => {
      seeking = false;
      if (lyricsLines.length) syncLyrics(audio.currentTime, true);
    };
    seek.addEventListener("change", endSeek);
    seek.addEventListener("pointerup", endSeek);

    /* 倍速切换 */
    const savedRate = Number(store.get("hamlet-speed"));
    const savedIdx = SPEEDS.indexOf(savedRate);
    if (savedIdx >= 0) rateIdx = savedIdx;
    speedBtn.addEventListener("click", () => {
      rateIdx = (rateIdx + 1) % SPEEDS.length;
      paintSpeed();
      store.set("hamlet-speed", String(SPEEDS[rateIdx]));
      toast("播放速度：" + SPEEDS[rateIdx] + "×");
    });

    /* 歌词面板：自动跟随播放；用户手动滚动时暂让位，可一键回到当前句 */
    lyricsToggle.addEventListener("click", () => {
      const opening = lyricsBox.hidden;
      lyricsBox.hidden = !opening;
      lyricsToggle.setAttribute("aria-expanded", String(opening));
      if (opening) {
        measureLyrics();
        syncLyrics(audio.currentTime, true);
      }
    });
    lyricsScroll.addEventListener("scroll", () => {
      const now = Date.now();
      if (now < programmaticUntil && Math.abs(lyricsScroll.scrollTop - programmaticTop) < 2) return;
      userScrollUntil = now + 3500;
      lyricsLocate.hidden = false;
    });
    lyricsLocate.addEventListener("click", () => {
      userScrollUntil = 0;
      lyricsLocate.hidden = true;
      measureLyrics();
      syncLyrics(audio.currentTime, true);
    });
    window.addEventListener("resize", () => {
      if (!lyricsBox.hidden) {
        measureLyrics();
        syncLyrics(audio.currentTime, true);
      }
    });

    /* 播放中逐帧刷新进度与歌词滚动，让高亮与滚动严格跟随播放时间 */
    function tick() {
      rafId = 0;
      if (!audio.paused && !seeking) {
        cur.textContent = fmt(audio.currentTime);
        paintSeek();
        syncLyrics(audio.currentTime, false);
      }
      if (!audio.paused) rafId = requestAnimationFrame(tick);
    }
    function startTick() { if (!rafId) rafId = requestAnimationFrame(tick); }
    function stopTick() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    audio.addEventListener("play", () => { paint(); startTick(); });
    audio.addEventListener("pause", () => { paint(); stopTick(); });
    audio.addEventListener("timeupdate", () => {
      cur.textContent = fmt(audio.currentTime);
      if (!seeking) paintSeek();
      syncLyrics(audio.currentTime, false);
    });
    audio.addEventListener("seeked", () => { seeking = false; syncLyrics(audio.currentTime, true); });
    audio.addEventListener("loadedmetadata", () => {
      dur.textContent = fmt(audio.duration);
      paintSeek();
      syncLyrics(audio.currentTime, true);
    });
    audio.addEventListener("ended", () => { if (tracks.length > 1) load(idx + 1, true); else paint(); });
    audio.addEventListener("error", () => toast("音频未加载，可到「管理后台 · 音乐」里检查文件"));

    $("#musicBtn").addEventListener("click", () => {
      $("#musicCard").scrollIntoView({ behavior: "smooth", block: "center" });
      const t = tracks[idx];
      if (t) toast((t.title || "音乐") + (t.artist ? " · " + t.artist : ""));
    });

    if (tracks.length) {
      renderList();
      load(0, false);
      tryAutoplay();
    } else {
      listEl.innerHTML = '<li class="track-empty">还没有音乐，到「管理后台 · 音乐」上传吧</li>';
    }

    /* 进入网站自动播放；浏览器拦截时在用户首次交互后自动开始 */
    function tryAutoplay() {
      if (!tracks.length) return;
      const events = ["pointerdown", "touchstart", "keydown"];
      const kick = () => {
        events.forEach((ev) => document.removeEventListener(ev, kick, true));
        if (audio.paused) audio.play().then(paint).catch(() => {});
      };
      audio.play().then(paint).catch(() => {
        events.forEach((ev) => document.addEventListener(ev, kick, true));
        toast("浏览器限制了自动播放，点一下页面任意位置即可开始听歌");
      });
    }
  }

  /* ---------- 二次元氛围：花瓣 + 吉祥物（纯装饰，不自动播放声音） ---------- */
  function initAnime() {
    const petals = $("#petals");
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 12; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      const size = 6 + Math.random() * 7;
      p.style.left = `${Math.random() * 100}%`;
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.setProperty("--drift", `${Math.round((Math.random() - 0.5) * 220)}px`);
      p.style.animationDuration = `${11 + Math.random() * 12}s`;
      p.style.animationDelay = `${-Math.random() * 18}s`;
      frag.appendChild(p);
    }
    petals.appendChild(frag);

    const greetings = [
      "欢迎来到 Hamlet 的小站！",
      "今天也要开心写代码～",
      "想了解我？去「关于」看看。",
      "按 / 可以快速搜索文章哦。",
      "记得去 GitHub 看看我的项目。"
    ];
    const bubble = $("#mascotBubble");
    const mascot = $("#mascot");
    let index = 0;
    let timer;
    mascot.addEventListener("click", () => {
      bubble.textContent = greetings[index % greetings.length];
      index++;
      bubble.classList.add("show");
      clearTimeout(timer);
      timer = setTimeout(() => bubble.classList.remove("show"), 3200);
    });

    initHeroCarousel();
    initHeroInteraction();
    initHeroSky();
  }

  /* ---------- 流星与烟花（首页背景动效） ---------- */
  function initHeroSky() {
    const canvas = $("#heroSky");
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = 0, H = 0, dpr = 1, raf = 0, last = 0;
    const meteors = [];
    const sparks = [];
    const rockets = [];
    let meteorTimer = 0.3;
    let fireworkTimer = 1.6;
    const mobile = window.innerWidth < 760;

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      // 手机端限制为 1 倍像素，降低首屏 canvas 绘制开销
      dpr = mobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width; H = rect.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    const fwColors = [
      [255, 110, 199], // 粉
      [110, 231, 255], // 青
      [255, 214, 112], // 金
      [178, 140, 255], // 紫
      [140, 255, 200]  // 绿
    ];

    function spawnMeteor() {
      const fromLeft = Math.random() > 0.5;
      const x = fromLeft ? -40 + Math.random() * W * 0.35 : W * 0.6 + Math.random() * W * 0.55;
      const y = -30 + Math.random() * H * 0.28;
      const angle = fromLeft ? (Math.PI / 180) * (52 + Math.random() * 18) : (Math.PI / 180) * (110 + Math.random() * 18);
      const speed = 460 + Math.random() * 320;
      meteors.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        max: 0.9 + Math.random() * 0.7,
        len: 130 + Math.random() * 130,
        w: mobile ? 2.2 : 2.8
      });
    }

    function spawnFirework() {
      const x = W * (0.14 + Math.random() * 0.72);
      const peakY = H * (0.14 + Math.random() * 0.3);
      rockets.push({
        x, y: H + 8,
        vy: -(H * 0.62 + Math.random() * H * 0.22),
        peakY,
        color: fwColors[(Math.random() * fwColors.length) | 0],
        trail: []
      });
    }

    function explode(rocket) {
      const n = mobile ? 36 : 58;
      const base = 90 + Math.random() * 70;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.22;
        const v = base * (0.45 + Math.random() * 0.75);
        sparks.push({
          x: rocket.x, y: rocket.y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0,
          max: 1.1 + Math.random() * 0.8,
          color: rocket.color,
          r: 1.4 + Math.random() * 1.8
        });
      }
    }

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05) || 0.016;
      last = now;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      meteorTimer -= dt;
      const minMeteors = mobile ? 3 : 5;
      if (meteorTimer <= 0 || meteors.length < minMeteors) {
        spawnMeteor();
        if (meteors.length < minMeteors && Math.random() > 0.5) spawnMeteor();
        meteorTimer = 0.18 + Math.random() * 0.35;
      }
      fireworkTimer -= dt;
      if (fireworkTimer <= 0) {
        spawnFirework();
        fireworkTimer = 2.4 + Math.random() * 2.6;
      }

      /* 流星 */
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life += dt;
        if (m.life > m.max) { meteors.splice(i, 1); continue; }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const fade = Math.sin(Math.PI * (m.life / m.max));
        const tx = m.x - m.vx * (m.len / 900);
        const ty = m.y - m.vy * (m.len / 900);
        const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, `rgba(255,255,255,${fade})`);
        grad.addColorStop(0.35, `rgba(186,226,255,${0.78 * fade})`);
        grad.addColorStop(1, "rgba(186,226,255,0)");
        ctx.shadowColor = `rgba(186,226,255,${0.9 * fade})`;
        ctx.shadowBlur = 12;
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.w;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = `rgba(255,255,255,${0.9 * fade})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.w * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      /* 烟花火箭 */
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y, life: 0 });
        if (r.trail.length > 10) r.trail.shift();
        r.y += r.vy * dt;
        r.vy += 26 * dt;
        if (r.y <= r.peakY || r.vy >= -30) {
          explode(r);
          rockets.splice(i, 1);
          continue;
        }
        for (let t = 0; t < r.trail.length; t++) {
          const p = r.trail[t];
          p.life += dt;
          const a = (1 - t / r.trail.length) * 0.5;
          ctx.fillStyle = `rgba(${r.color[0]},${r.color[1]},${r.color[2]},${a})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(255,255,255,0.95)`;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      /* 烟花粒子 */
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life > s.max) { sparks.splice(i, 1); continue; }
        s.vx *= 0.985;
        s.vy = s.vy * 0.985 + 46 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const fade = 1 - s.life / s.max;
        const twinkle = 0.72 + 0.28 * Math.sin(s.life * 22 + s.x);
        const a = fade * twinkle;
        ctx.fillStyle = `rgba(${s.color[0]},${s.color[1]},${s.color[2]},${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (0.6 + fade * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
      } else {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
  }

  /* ---------- 首页背景轮播（无闪黑交叉淡化） ---------- */
  function initHeroCarousel() {
    const hero = $("#hero");
    if (!hero) return;
    const layers = [...hero.querySelectorAll(".hero-bg-layer")];
    if (layers.length < 2) return;

    // 依据 CSS 的 transition 时长，留一点余量再撤掉旧层
    const FADE_MS = 1400;
    const HOLD_MS = 6000;   // 每张停留 6 秒，4 张共 24 秒一轮
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let z = 1;
    layers.forEach((layer) => { layer.style.zIndex = 0; });
    layers[0].style.zIndex = ++z;
    // 首帧直接不透明，避免页面刚打开时第一层淡入而短暂露底
    layers[0].style.transition = "none";
    layers[0].classList.add("is-active");
    void layers[0].offsetWidth;
    layers[0].style.transition = "";

    if (reduce) return;  // 减少动态效果：静止显示第一张

    let current = 0;
    setInterval(() => {
      const prev = layers[current];
      current = (current + 1) % layers.length;
      const next = layers[current];

      // 下一张放到最上层，先保持透明，再淡入
      next.style.zIndex = ++z;
      // 强制一次重排，确保从 opacity:0 开始过渡
      void next.offsetWidth;
      next.classList.add("is-active");

      // 淡入完成后才撤掉旧层，此时旧层已被完全遮住
      setTimeout(() => {
        prev.classList.remove("is-active");
        prev.style.zIndex = 0;
      }, FADE_MS + 120);
    }, HOLD_MS);
  }

  /* ---------- 首页 Hero 点击交互与特效 ---------- */
  function initHeroInteraction() {
    const hero = $("#hero");
    if (!hero) return;
    const figure = hero.querySelector(".hero-figure");
    const bg = hero.querySelector(".hero-bg");
    const fx = hero.querySelector(".hero-fx");
    if (!figure || !bg || !fx) return;

    const lines = [
      "你好呀，欢迎来到我的小站～",
      "再点我一下，换个姿势给你看 ✨",
      "今天也要开开心心写代码！",
      "点点背景，有惊喜等着你 ⭐",
      "想认识我？点右上角 Hamlet 去关于页。"
    ];
    let lineIndex = 0;
    const bubble = hero.querySelector(".hero-bubble");

    // 点击人物时轮换全身动作状态（同一角色，动作与表情都不同）
    // 三张图已统一到相同画布尺寸，只靠透明度切换，人物不会位移或缩放
    const poses = [...hero.querySelectorAll(".hero-pose")];
    let poseIndex = 0;
    poses.forEach((img) => { const pre = new Image(); pre.src = img.src; }); // 预加载，避免首次切换闪空白

    // 在某个坐标绽放一组粒子
    function burst(x, y, kind) {
      const colors = kind === "heart"
        ? ["#ff8fb1", "#ffb3c8", "#ffa8cf", "#fff1f6"]
        : ["#ffffff", "#bfe4ff", "#d9ff5a", "#ffd9f0"];
      const count = 12;
      for (let i = 0; i < count; i++) {
        const p = document.createElement("span");
        p.className = "fx-particle" + (kind === "heart" ? " heart" : "");
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const dist = 50 + Math.random() * 90;
        p.style.left = x + "px";
        p.style.top = y + "px";
        p.style.background = colors[i % colors.length];
        p.style.setProperty("--dx", Math.cos(angle) * dist + "px");
        p.style.setProperty("--dy", Math.sin(angle) * dist - 40 + "px");
        p.style.animationDelay = Math.random() * 0.08 + "s";
        fx.appendChild(p);
        setTimeout(() => p.remove(), 1100);
      }
      const ring = document.createElement("span");
      ring.className = "fx-ring";
      ring.style.left = x + "px";
      ring.style.top = y + "px";
      fx.appendChild(ring);
      setTimeout(() => ring.remove(), 700);
    }

    // 点击人物：跳动 + 爱心粒子 + 气泡
    figure.addEventListener("click", (e) => {
      figure.classList.remove("tapped");
      void figure.offsetWidth;
      figure.classList.add("tapped");
      setTimeout(() => figure.classList.remove("tapped"), 600);

      const hr = hero.getBoundingClientRect();
      const fr = figure.getBoundingClientRect();
      // 键盘触发的 click 没有坐标，回退到人物中心
      const px = e.clientX || (fr.left + fr.width / 2);
      const py = e.clientY || (fr.top + fr.height / 2);
      burst(px - hr.left, py - hr.top, "heart");

      // 动作状态切换：淡出当前、淡入下一张，保持到下次点击
      if (poses.length > 1) {
        poses[poseIndex % poses.length].classList.remove("is-current");
        poseIndex++;
        poses[poseIndex % poses.length].classList.add("is-current");
      }

      if (bubble) {
        bubble.textContent = lines[lineIndex % lines.length];
        lineIndex++;
        bubble.classList.add("show");
        clearTimeout(bubble._timer);
        bubble._timer = setTimeout(() => bubble.classList.remove("show"), 2600);
      }
    });

    // 键盘操作：回车/空格等同点击人物
    figure.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        figure.click();
      }
    });

    // 点击背景：星光粒子 + 涟漪
    bg.addEventListener("click", (e) => {
      const r = hero.getBoundingClientRect();
      burst(e.clientX - r.left, e.clientY - r.top, "star");
    });
  }

  /* ---------- 启动 ---------- */
  initShell();
  initAnime();
  renderStats();
  renderUpdates();
  renderCalendar();
  initSearch();
  initPlayer();
  if (!location.hash) location.hash = "#/home";
  render();

  window.addEventListener("hashchange", render);
  document.addEventListener("click", (e) => {
    if (e.target.closest("#commentsRetry")) {
      if (currentPostId) loadComments(currentPostId);
    }
  });
  $("#prevMonth").addEventListener("click", () => {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
    renderCalendar();
  });
  $("#nextMonth").addEventListener("click", () => {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
    renderCalendar();
  });
})();
