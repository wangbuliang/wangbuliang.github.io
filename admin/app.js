/* Violet 博客管理后台前端逻辑（无依赖） */
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

let state = { site: {}, giscus: {}, posts: [] };
let dirty = false;
let editingId = null;          // null = 新文章
let confirmCb = null;

/* ---------------- Markdown 双向转换 ----------------
   编辑器里用 Markdown 写作；保存时自动转 HTML 存进博客；
   打开文章时把已存的 HTML 转回 Markdown 显示。 */

function mdEscape(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function mdInline(text) {
  const stash = [];
  const keep = (html) => { stash.push(html); return "\u0001" + (stash.length - 1) + "\u0001"; };
  // 先保护行内代码
  text = String(text).replace(/`([^`\n]+)`/g, (m, c) => keep("<code>" + mdEscape(c) + "</code>"));
  text = mdEscape(text);
  // 图片 / 链接
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, a, u) => keep('<img src="' + mdEscape(u) + '" alt="' + mdEscape(a) + '">'));
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) => keep('<a href="' + mdEscape(u) + '" target="_blank" rel="noopener">' + a + "</a>"));
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  return text.replace(/\u0001(\d+)\u0001/g, (m, i) => stash[+i]);
}

function markdownToHtml(md) {
  const lines = String(md || "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    // 代码块
    if (/^```/.test(line.trim())) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) { buf.push(lines[i]); i++; }
      i++;
      out.push("<pre><code>" + mdEscape(buf.join("\n")) + "</code></pre>");
      continue;
    }
    // 标题
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) { const lv = h[1].length; out.push("<h" + lv + ">" + mdInline(h[2]) + "</h" + lv + ">"); i++; continue; }
    // 分割线
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push("<hr>"); i++; continue; }
    // 引用
    if (/^\s*>/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
      out.push("<blockquote>" + markdownToHtml(buf.join("\n")) + "</blockquote>");
      continue;
    }
    // 列表
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const tag = ordered ? "ol" : "ul";
      const re = ordered ? /^\s*\d+\.\s+/ : /^\s*[-*+]\s+/;
      const items = [];
      while (i < lines.length && re.test(lines[i])) {
        items.push("<li>" + mdInline(lines[i].replace(re, "")) + "</li>");
        i++;
      }
      out.push("<" + tag + ">" + items.join("") + "</" + tag + ">");
      continue;
    }
    // 普通段落（软换行转 <br>）
    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() &&
           !/^(#{1,4}\s|```|\s*>|\s*([-*+]|\d+\.)\s)/.test(lines[i])) {
      buf.push(lines[i]); i++;
    }
    out.push("<p>" + buf.map(mdInline).join("<br>") + "</p>");
  }
  return out.join("\n");
}

function htmlToMarkdown(html) {
  const doc = new DOMParser().parseFromString("<div id='mdroot'>" + String(html || "") + "</div>", "text/html");
  const root = doc.getElementById("mdroot");
  const inline = (node) => {
    let s = "";
    node.childNodes.forEach((ch) => {
      if (ch.nodeType === 3) { s += ch.textContent; return; }
      if (ch.nodeType !== 1) return;
      const t = ch.tagName.toLowerCase();
      const inner = inline(ch);
      if (t === "strong" || t === "b") s += "**" + inner + "**";
      else if (t === "em" || t === "i") s += "*" + inner + "*";
      else if (t === "code") s += "`" + ch.textContent + "`";
      else if (t === "a") s += "[" + inner + "](" + (ch.getAttribute("href") || "") + ")";
      else if (t === "img") s += "![" + (ch.getAttribute("alt") || "") + "](" + (ch.getAttribute("src") || "") + ")";
      else if (t === "br") s += "  \n";
      else s += inner;
    });
    return s;
  };
  const blocks = [];
  let lastList = null;
  const pushBlock = (text) => { blocks.push(text); lastList = null; };
  const pushItem = (prefix, marker, text) => {
    const cur = prefix + marker;
    if (lastList && lastList.prefix === prefix && lastList.marker === marker) {
      lastList.block.text += "\n" + cur + text;
    } else {
      const block = { text: cur + text };
      blocks.push(block);
      lastList = { prefix, marker, block };
    }
  };
  const convert = (container, prefix) => {
    container.childNodes.forEach((node) => {
      if (node.nodeType === 3) {
        if (node.textContent.trim()) pushBlock(prefix + node.textContent.trim());
        return;
      }
      if (node.nodeType !== 1) return;
      const t = node.tagName.toLowerCase();
      if (/^h[1-4]$/.test(t)) pushBlock(prefix + "#".repeat(+t[1]) + " " + inline(node).trim());
      else if (t === "p") pushBlock(prefix + inline(node).trim());
      else if (t === "blockquote") convert(node, prefix + "> ");
      else if (t === "ul" || t === "ol") {
        node.querySelectorAll(":scope > li").forEach((li, idx) => {
          pushItem(prefix, t === "ol" ? "1. " : "- ", inline(li).trim());
        });
      } else if (t === "pre") {
        pushBlock(prefix + "```\n" + node.textContent.replace(/\n$/, "") + "\n```");
      } else if (t === "hr") pushBlock(prefix + "---");
      else if (t === "div" || t === "section" || t === "article") convert(node, prefix);
      else pushBlock(prefix + inline(node).trim());
    });
  };
  convert(root, "");
  return blocks.map((b) => (typeof b === "string" ? b : b.text)).join("\n\n");
}

/* ---------------- 基础 ---------------- */

function toast(msg, isErr = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.toggle("err", isErr);
  t.classList.remove("hidden");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.add("hidden"), 3200);
}

function confirmAsk(text) {
  return new Promise((res) => {
    $("#confirmText").textContent = text;
    $("#confirmMask").classList.remove("hidden");
    confirmCb = res;
  });
}

$("#confirmYes").onclick = () => {
  $("#confirmMask").classList.add("hidden");
  confirmCb && confirmCb(true);
};
$("#confirmNo").onclick = () => {
  $("#confirmMask").classList.add("hidden");
  confirmCb && confirmCb(false);
};

function setDirty(v = true) {
  dirty = v;
  $("#dirtyFlag").classList.toggle("hidden", !v);
  if (v) $("#saveFlag").classList.add("hidden");
}

function markSaved() {
  setDirty(false);
  $("#saveFlag").classList.remove("hidden");
  setTimeout(() => $("#saveFlag").classList.add("hidden"), 2500);
}

async function api(path, opts = {}) {
  const r = await fetch(path, opts);
  let data = {};
  try { data = await r.json(); } catch { /* ignore */ }
  if (!r.ok || data.ok === false) {
    throw new Error(data.error || `请求失败（${r.status}）`);
  }
  return data;
}

async function loadAll() {
  const data = await api("/api/data");
  state.site = data.site || {};
  state.giscus = data.giscus || {};
  state.posts = data.posts || [];
  renderAll();
}

function renderAll() {
  renderPosts();
  renderTracks();
  renderLinks();
  renderResources();
  renderSite();
  renderDashboard();
}

/* ---------------- 视图切换 ---------------- */

const viewTitles = {
  dashboard: "仪表盘", posts: "文章管理", music: "音乐",
  links: "友情链接", resources: "资源库", site: "站点设置", comments: "评论管理", publish: "发布上线"
};

function goto(view) {
  $$(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
  $("#viewTitle").textContent = viewTitles[view] || view;
  if (location.hash.slice(1) !== view) history.replaceState(null, "", "#" + view);
  if (view === "publish") refreshGit();
  if (view === "posts") showList();
  if (view === "comments") renderComments();
}

$$(".nav-item").forEach((b) => (b.onclick = () => goto(b.dataset.view)));
$$("[data-goto]").forEach((b) => (b.onclick = () => goto(b.dataset.goto)));

/* ---------------- 评论管理（Giscus 挂载） ---------------- */

/* ---------------- 评论管理（服务端代理 GitHub Discussions） ---------------- */
const COMMENTS_API = "https://hamlet-blog-admin.app.workbuddy.host";
const COMMENTS_SHARE = "3TFT6JP7OQ";
const commentsApiUrl = (p) => COMMENTS_API + p + (p.includes("?") ? "&" : "?") + "sharecode=" + COMMENTS_SHARE;
const commentAuthHeaders = () =>
  typeof getToken === "function" ? { "X-Admin-Token": getToken() } : {};

let commentsInited = false;
let adminCommentTerm = "";

function renderComments() {
  const sel = $("#commentPost");
  if (!sel) return;
  const posts = state.posts || [];
  const prev = sel.value;
  sel.innerHTML = posts.map((p) =>
    `<option value="${escAttr(p.id)}">${escAttr(p.title)}（${escAttr(p.id)}）</option>`
  ).join("");
  if (prev && posts.some((p) => p.id === prev)) sel.value = prev;
  if (!commentsInited) {
    commentsInited = true;
    sel.onchange = () => mountAdminComments(sel.value);
    $("#adminGiscusRetry").onclick = () => mountAdminComments(sel.value);
  }
  mountAdminComments(sel.value || (posts[0] && posts[0].id));
}

async function mountAdminComments(term) {
  const box = $("#adminGiscus");
  if (!box || !term) return;
  adminCommentTerm = term;
  box.innerHTML = '<p class="muted">评论加载中…</p>';
  try {
    const r = await fetch(commentsApiUrl("/api/comments?post=" + encodeURIComponent(term)), { cache: "no-store" });
    const d = await r.json();
    if (!r.ok || d.ok === false) throw new Error(d.error || "加载失败");
    const list = d.comments || [];
    $("#giscusHint").innerHTML = d.discussionUrl
      ? `共 ${list.length} 条评论 · <a href="${escAttr(d.discussionUrl)}" target="_blank" rel="noopener">查看对应 Discussion ↗</a>`
      : "暂无对应 Discussion";
    if (!list.length) { box.innerHTML = '<p class="muted">这篇文章还没有评论。</p>'; return; }
    box.innerHTML = '<div class="admin-comment-list">' + list.map((c) =>
      `<div class="admin-comment">
        <div><strong>${escAttr(c.author)}</strong> <span class="muted small">${escAttr(c.createdAt ? new Date(c.createdAt).toLocaleString("zh-CN", { hour12: false }) : "")}</span></div>
        <p>${escAttr(c.text)}</p>
        <button type="button" class="btn btn-mini btn-danger" data-del="${escAttr(c.id)}">删除</button>
      </div>`).join("") + '</div>';
    box.querySelectorAll("[data-del]").forEach((btn) => {
      btn.onclick = async () => {
        if (!await confirmAsk("确定删除这条评论吗？删除后不可恢复。")) return;
        try {
          const rr = await fetch(commentsApiUrl("/api/comments/delete"), {
            method: "POST",
            headers: Object.assign({ "Content-Type": "application/json" }, commentAuthHeaders()),
            body: JSON.stringify({ id: btn.dataset.del })
          });
          const dd = await rr.json();
          if (!rr.ok || dd.ok === false) throw new Error(dd.error || "删除失败");
          toast("评论已删除");
          mountAdminComments(adminCommentTerm);
        } catch (e) { toast(e.message, true); }
      };
    });
  } catch (e) {
    box.innerHTML = '<p class="muted">评论加载失败：' + escAttr(e.message) + '</p>';
  }
}

function escAttr(v) {
  return String(v == null ? "" : v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* ---------------- 仪表盘 ---------------- */

async function renderDashboard() {
  $("#statPosts").textContent = state.posts.length;
  $("#statTime").textContent = new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
  try {
    const st = await api("/api/status");
    $("#statBranch").textContent = st.branch || "–";
    $("#statDirty").textContent = st.dirty ? "有改动" : "干净";
    $("#dashLog").innerHTML = (st.log || []).map((l) => `<li>${escapeHtml(l)}</li>`).join("") || '<li class="muted">暂无提交</li>';
  } catch (e) {
    $("#dashLog").innerHTML = `<li class="muted">读取失败：${escapeHtml(e.message)}</li>`;
  }
}

/* ---------------- 文章 ---------------- */

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function renderPosts() {
  const tb = $("#postTable tbody");
  $("#postCount").textContent = `共 ${state.posts.length} 篇`;
  tb.innerHTML = state.posts.map((p, i) => `
    <tr>
      <td><b>${escapeHtml(p.title)}</b><div class="muted small">/post/${escapeHtml(p.id)}</div></td>
      <td>${escapeHtml(p.date || "")}</td>
      <td>${escapeHtml(p.category || "")}</td>
      <td>${(p.tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}</td>
      <td>${p.demo ? '<span class="badge badge-demo">示例</span>' : '<span class="badge badge-ok">正式</span>'}</td>
      <td>
        <button class="btn btn-mini" data-edit="${i}">编辑</button>
        <button class="btn btn-mini" data-del="${i}">删除</button>
      </td>
    </tr>`).join("");

  $$("#postTable [data-edit]").forEach((b) => (b.onclick = () => editPost(+b.dataset.edit)));
  $$("#postTable [data-del]").forEach((b) => (b.onclick = async () => {
    const p = state.posts[+b.dataset.del];
    if (await confirmAsk(`确定删除《${p.title}》吗？\n（保存后才会真正写入文件）`)) {
      state.posts.splice(+b.dataset.del, 1);
      setDirty();
      renderPosts();
      toast("已从列表移除，记得点「保存到本地」");
    }
  }));
}

function showList() {
  $("#postListWrap").classList.remove("hidden");
  $("#postEditor").classList.add("hidden");
}

function showEditor() {
  $("#postListWrap").classList.add("hidden");
  $("#postEditor").classList.remove("hidden");
}

function editPost(index) {
  const p = state.posts[index];
  editingId = p.id;
  $("#editorTitle").textContent = "编辑文章：" + p.title;
  $("#fTitle").value = p.title || "";
  $("#fId").value = p.id || "";
  $("#fDate").value = p.date || "";
  $("#fCategory").value = p.category || "";
  $("#fTags").value = (p.tags || []).join(", ");
  $("#fExcerpt").value = p.excerpt || "";
  $("#fCover").value = p.cover || "";
  renderPostCoverPreview(p.cover || "");
  $("#fDemo").checked = !!p.demo;
  $("#fContent").value = htmlToMarkdown(p.content || "");
  const v = p.video || {};
  $("#fVideoType").value = v.type || "";
  $("#fVideoSrc").value = v.src || "";
  $("#fVideoTitle").value = v.title || "";
  $("#previewPost").href = "https://wangbuliang.github.io/#/post/" + encodeURIComponent(p.id);
  $("#previewPost").classList.remove("hidden");
  showEditor();
}

function renderPostCoverPreview(cover) {
  const img = $("#postCoverPreview");
  if (cover) {
    img.src = "/site/" + cover;
    img.classList.remove("hidden");
  } else {
    img.classList.add("hidden");
    img.removeAttribute("src");
  }
}

$("#uploadPostCover").onclick = () => $("#postCoverFile").click();
$("#postCoverFile").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const rel = await uploadFile(file);
    $("#fCover").value = rel;
    renderPostCoverPreview(rel);
    toast("封面已上传：" + rel);
  } catch (err) { toast(err.message, true); }
};
$("#fCover").addEventListener("input", () => renderPostCoverPreview($("#fCover").value.trim()));

$("#newPostBtn").onclick = () => {
  editingId = null;
  $("#editorTitle").textContent = "写新文章";
  $("#fTitle").value = "";
  $("#fId").value = "";
  $("#fDate").value = new Date().toISOString().slice(0, 10);
  $("#fCategory").value = "";
  $("#fTags").value = "";
  $("#fExcerpt").value = "";
  $("#fCover").value = "";
  renderPostCoverPreview("");
  $("#fDemo").checked = false;
  $("#fContent").value = "";
  $("#fVideoType").value = "";
  $("#fVideoSrc").value = "";
  $("#fVideoTitle").value = "";
  $("#previewPost").classList.add("hidden");
  showEditor();
  $("#fTitle").focus();
};

$("#backToList").onclick = showList;
$("#cancelEdit").onclick = showList;

$("#savePost").onclick = () => {
  const id = $("#fId").value.trim();
  const title = $("#fTitle").value.trim();
  if (!title) return toast("标题不能为空", true);
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id)) return toast("文章 id 只能用英文、数字、短横线、下划线", true);
  const dup = state.posts.find((p) => p.id === id && p.id !== editingId);
  if (dup) return toast(`id「${id}」已被《${dup.title}》使用`, true);

  const videoType = $("#fVideoType").value;
  const post = {
    id,
    date: $("#fDate").value || new Date().toISOString().slice(0, 10),
    category: $("#fCategory").value.trim(),
    tags: $("#fTags").value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
    title,
    excerpt: $("#fExcerpt").value.trim(),
    cover: $("#fCover").value.trim(),
    content: markdownToHtml($("#fContent").value)
  };
  if ($("#fDemo").checked) post.demo = true;
  if (videoType && $("#fVideoSrc").value.trim()) {
    post.video = {
      type: videoType,
      src: $("#fVideoSrc").value.trim(),
      title: $("#fVideoTitle").value.trim() || "视频"
    };
  }

  if (editingId && editingId !== id) {
    const old = state.posts.find((p) => p.id === editingId);
    if (old) Object.assign(old, post);
  } else if (editingId) {
    Object.assign(state.posts.find((p) => p.id === editingId), post);
  } else {
    state.posts.unshift(post);
  }
  editingId = id;
  setDirty();
  renderPosts();
  toast("文章已更新，记得点「保存到本地」");
};

/* 正文小工具 */
function insertAtCursor(ta, text) {
  const s = ta.selectionStart, e = ta.selectionEnd;
  ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
  ta.focus();
  ta.selectionStart = ta.selectionEnd = s + text.length;
  setDirty();
}

function wrapSelection(ta, before, after) {
  const s = ta.selectionStart, e = ta.selectionEnd;
  const sel = ta.value.slice(s, e) || "加粗文字";
  ta.value = ta.value.slice(0, s) + before + sel + after + ta.value.slice(e);
  ta.focus();
  ta.selectionStart = s + before.length;
  ta.selectionEnd = s + before.length + sel.length;
  setDirty();
}

$("#insertP").onclick = () => insertAtCursor($("#fContent"), "\n\n");
$("#insertH2").onclick = () => insertAtCursor($("#fContent"), "\n\n## 小标题\n\n");
$("#insertBold").onclick = () => wrapSelection($("#fContent"), "**", "**");
$("#insertImg").onclick = () => $("#imgUpload").click();
$("#imgUpload").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const rel = await uploadFile(file);
    insertAtCursor($("#fContent"), `\n\n![${file.name.replace(/\.[a-z0-9]+$/i, "")}](${rel})\n\n`);
    toast("图片已上传：" + rel);
  } catch (err) {
    toast(err.message, true);
  }
};
$("#fContent").addEventListener("input", () => setDirty());

/* ---------------- 上传 ---------------- */

async function uploadFile(file) {
  const data = await api("/api/upload?name=" + encodeURIComponent(file.name), {
    method: "POST",
    body: file
  });
  return data.path;
}

/* ---------------- 音乐（歌单） ---------------- */
let editingTrack = -1;

function getTracks() {
  const m = state.site.music || {};
  let list = Array.isArray(m.tracks) ? m.tracks : (m.src ? [m] : []);
  list = list.filter((t) => t && t.src);
  state.site.music = { tracks: list };
  return list;
}

/* 与前台一致的 LRC 解析，仅用于后台预览与统计 */
function parseLRCAdmin(text) {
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

function fmtLrcTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.round((sec - Math.floor(sec)) * 100);
  return `[${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}]`;
}

function updateLyricsPreview() {
  const box = $("#mLyricsPreview");
  const lines = parseLRCAdmin($("#mLyrics").value);
  if (!lines.length) {
    box.innerHTML = $("#mLyrics").value.trim()
      ? '<span class="lp-warn">尚未识别到有效时间标签，请使用 [mm:ss.xx] 格式</span>'
      : '<span>暂无歌词 · 可直接编辑，或边试听边点「插入当前时间」逐句打轴</span>';
    return;
  }
  box.innerHTML = `<div class="small" style="margin-bottom:4px">已识别 ${lines.length} 句歌词（保存后按时间顺序同步）</div>` +
    lines.slice(0, 12).map((l) =>
      `<div class="lp-line"><span class="lp-time">${fmtLrcTime(l.t)}</span><span>${escapeHtml(l.text)}</span></div>`).join("") +
    (lines.length > 12 ? '<div class="small">… 其余 ' + (lines.length - 12) + ' 句</div>' : "");
}

$("#mLyrics").addEventListener("input", updateLyricsPreview);

$("#lyricsStampBtn").onclick = () => {
  const audio = $("#audioPreview");
  const sec = isFinite(audio.currentTime) ? audio.currentTime : 0;
  const stamp = fmtLrcTime(sec);
  const ta = $("#mLyrics");
  const start = ta.selectionStart ?? ta.value.length;
  const end = ta.selectionEnd ?? start;
  const before = ta.value.slice(0, start);
  const after = ta.value.slice(end);
  const prefix = before && !before.endsWith("\n") ? "\n" : "";
  const insert = prefix + stamp + "歌词内容";
  ta.value = before + insert + after;
  ta.focus();
  ta.setSelectionRange(before.length + prefix.length + stamp.length, before.length + insert.length);
  updateLyricsPreview();
  toast("已插入 " + stamp + "，输入该句歌词后继续试听打轴");
};

function renderTracks() {
  const tracks = getTracks();
  const tb = $("#trackTable tbody");
  tb.innerHTML = tracks.map((t, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><b>${escapeHtml(t.title || "未命名")}</b></td>
      <td>${escapeHtml(t.artist || "")}</td>
      <td class="muted small">${escapeHtml(t.src || "")}</td>
      <td>${(() => { const n = parseLRCAdmin(t.lyrics).length; return n ? `<span class="badge badge-ok">${n} 句</span>` : '<span class="muted">—</span>'; })()}</td>
      <td>
        <button class="btn btn-mini" data-up="${i}" title="上移">↑</button>
        <button class="btn btn-mini" data-down="${i}" title="下移">↓</button>
        <button class="btn btn-mini" data-edit="${i}">编辑</button>
        <button class="btn btn-mini" data-del="${i}">删除</button>
      </td>
    </tr>`).join("") || '<tr><td colspan="6" class="muted">还没有曲目，点右上「添加一首」</td></tr>';

  $$("#trackTable [data-up]").forEach((b) => (b.onclick = () => {
    const i = +b.dataset.up, list = getTracks();
    if (i > 0) {
      [list[i - 1], list[i]] = [list[i], list[i - 1]];
      state.site.music = { tracks: list };
      setDirty(); renderTracks();
    }
  }));
  $$("#trackTable [data-down]").forEach((b) => (b.onclick = () => {
    const i = +b.dataset.down, list = getTracks();
    if (i < list.length - 1) {
      [list[i + 1], list[i]] = [list[i], list[i + 1]];
      state.site.music = { tracks: list };
      setDirty(); renderTracks();
    }
  }));
  $$("#trackTable [data-edit]").forEach((b) => (b.onclick = () => showTrackEditor(+b.dataset.edit)));
  $$("#trackTable [data-del]").forEach((b) => (b.onclick = async () => {
    const i = +b.dataset.del;
    const t = getTracks()[i];
    if (await confirmAsk(`确定把《${t.title || t.src}》从歌单移除吗？\n（保存后才会真正写入文件）`)) {
      getTracks().splice(i, 1);
      setDirty(); renderTracks();
      toast("已从歌单移除，记得保存");
    }
  }));
}

function showTrackEditor(i) {
  editingTrack = i;
  const t = (i >= 0 ? getTracks()[i] : null) || {};
  $("#trackEditorTitle").textContent = i >= 0 ? "编辑曲目：" + (t.title || "") : "添加曲目";
  $("#mTitle").value = t.title || "";
  $("#mArtist").value = t.artist || "";
  $("#mSrc").value = t.src || "";
  $("#mLyrics").value = t.lyrics || "";
  updateLyricsPreview();
  $("#coverPath").textContent = t.cover || "";
  $("#coverPreview").src = t.cover ? "/site/" + t.cover : "/site/assets/music-cover.webp";
  $("#audioPreview").src = t.src ? "/site/" + t.src : "";
  $("#trackEditor").classList.remove("hidden");
  $("#mTitle").focus();
}

$("#addTrack").onclick = () => showTrackEditor(-1);
$("#cancelTrack").onclick = () => $("#trackEditor").classList.add("hidden");

$("#saveTrack").onclick = () => {
  const src = $("#mSrc").value.trim();
  if (!src) return toast("请填写或上传音频文件", true);
  const t = {
    title: $("#mTitle").value.trim() || "未命名",
    artist: $("#mArtist").value.trim(),
    cover: $("#coverPath").textContent || "assets/music-cover.webp",
    src,
    lyrics: $("#mLyrics").value.trim()
  };
  const tracks = getTracks();
  if (editingTrack >= 0 && editingTrack < tracks.length) tracks[editingTrack] = t;
  else tracks.push(t);
  state.site.music = { tracks };
  $("#trackEditor").classList.add("hidden");
  setDirty();
  renderTracks();
  toast("曲目已更新，记得保存歌单");
};

$("#uploadCover").onclick = () => $("#coverFile").click();
$("#coverFile").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const rel = await uploadFile(file);
    $("#coverPath").textContent = rel;
    $("#coverPreview").src = "/site/" + rel;
    toast("封面已上传：" + rel);
  } catch (err) { toast(err.message, true); }
};

$("#uploadAudio").onclick = () => $("#audioFile").click();
$("#audioFile").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const rel = await uploadFile(file);
    $("#mSrc").value = rel;
    $("#audioPreview").src = "/site/" + rel;
    if (!$("#mTitle").value.trim()) {
      $("#mTitle").value = file.name.replace(/\.[^.]+$/, "");
    }
    toast("音频已上传：" + rel);
  } catch (err) { toast(err.message, true); }
};

$("#saveMusic").onclick = () => {
  state.site.music = { tracks: getTracks() };
  setDirty();
  toast("歌单已更新，记得点「保存到本地」");
};

/* ---------------- 友情链接 ---------------- */

function renderLinks() {
  const tb = $("#linkTable tbody");
  const links = state.site.links || [];
  tb.innerHTML = links.map((l, i) => `
    <tr data-i="${i}">
      <td><input data-f="name" value="${escapeHtml(l.name || "")}"></td>
      <td><input data-f="url" value="${escapeHtml(l.url || "")}"></td>
      <td><input data-f="desc" value="${escapeHtml(l.desc || "")}"></td>
      <td><button class="btn btn-mini" data-del="${i}">删除</button></td>
    </tr>`).join("");
  $$("#linkTable [data-del]").forEach((b) => (b.onclick = () => {
    state.site.links.splice(+b.dataset.del, 1);
    setDirty();
    renderLinks();
  }));
  $$("#linkTable input").forEach((inp) => (inp.oninput = () => {
    const tr = inp.closest("tr");
    state.site.links[+tr.dataset.i][inp.dataset.f] = inp.value;
    setDirty();
  }));
}

$("#addLink").onclick = () => {
  state.site.links = state.site.links || [];
  state.site.links.push({ name: "新链接", url: "https://", desc: "" });
  setDirty();
  renderLinks();
};

$("#saveLinks").onclick = () => {
  setDirty();
  toast("链接已更新，记得点「保存到本地」");
};

/* ---------------- 资源库 ---------------- */

let resourceEditIdx = -1;

function renderResources() {
  const tb = $("#resourceTable tbody");
  const list = state.site.resources || [];
  $("#resourceCount").textContent = "共 " + list.length + " 个";
  tb.innerHTML = list.map((r, i) => `
    <tr>
      <td><span class="tag">${escapeHtml(r.category || "其他")}</span></td>
      <td>${escapeHtml(r.name || "")}</td>
      <td><a href="${escapeHtml(r.url || "#")}" target="_blank" rel="noopener">${escapeHtml(r.url || "")}</a></td>
      <td>${escapeHtml(r.desc || "")}${r.tag ? " · " + escapeHtml(r.tag) : ""}</td>
      <td>
        <button class="btn btn-mini" data-edit="${i}">编辑</button>
        <button class="btn btn-mini btn-danger" data-del="${i}">删除</button>
      </td>
    </tr>`).join("") || '<tr><td colspan="5" class="muted">还没有资源，点「＋ 添加资源」开始</td></tr>';
  $$("#resourceTable [data-edit]").forEach((b) => (b.onclick = () => openResourceEditor(+b.dataset.edit)));
  $$("#resourceTable [data-del]").forEach((b) => (b.onclick = async () => {
    const r = state.site.resources[+b.dataset.del];
    if (await confirmAsk(`确定删除资源「${r.name}」吗？\n（保存后才会真正写入文件）`)) {
      state.site.resources.splice(+b.dataset.del, 1);
      setDirty();
      renderResources();
      toast("已从列表移除，记得点「保存数据」");
    }
  }));
}

function openResourceEditor(i) {
  const r = i >= 0 ? (state.site.resources || [])[i] : {};
  resourceEditIdx = i;
  $("#resourceEditorTitle").textContent = i >= 0 ? "编辑资源" : "添加资源";
  $("#rCategory").value = r.category || "图书";
  $("#rTag").value = r.tag || "";
  $("#rName").value = r.name || "";
  $("#rUrl").value = r.url || "";
  $("#rDesc").value = r.desc || "";
  $("#resourceListWrap").classList.add("hidden");
  $("#resourceEditor").classList.remove("hidden");
  $("#rName").focus();
}

function closeResourceEditor() {
  $("#resourceEditor").classList.add("hidden");
  $("#resourceListWrap").classList.remove("hidden");
  resourceEditIdx = -1;
}

$("#addResource").onclick = () => openResourceEditor(-1);
$("#resourceBack").onclick = closeResourceEditor;
$("#cancelResource").onclick = closeResourceEditor;
$("#saveResource").onclick = () => {
  const name = $("#rName").value.trim();
  const url = $("#rUrl").value.trim();
  if (!name || !url) { toast("请填写资源名称和网址", true); return; }
  if (!/^https?:\/\//i.test(url)) { toast("网址请以 http:// 或 https:// 开头", true); return; }
  const item = {
    category: $("#rCategory").value,
    name, url,
    desc: $("#rDesc").value.trim(),
    tag: $("#rTag").value.trim()
  };
  state.site.resources = state.site.resources || [];
  if (resourceEditIdx >= 0) state.site.resources[resourceEditIdx] = item;
  else state.site.resources.push(item);
  setDirty();
  closeResourceEditor();
  renderResources();
  toast("资源已更新，记得点「保存数据」");
};
$("#saveResources").onclick = () => {
  setDirty();
  toast("资源库已更新，记得点「保存数据」");
};

/* ---------------- 站点设置 ---------------- */

function renderAvatarPreview() {
  const p = $("#sAvatar").value.trim() || "assets/avatar-placeholder.svg";
  const url = /^https?:\/\//.test(p) ? p : "https://wangbuliang.github.io/" + p.replace(/^\/+/, "");
  $("#sAvatarPreview").src = url + (url.includes("?") ? "&" : "?") + "t=" + Date.now();
  $("#sAvatarPreview").onerror = () => { $("#sAvatarPreview").src = "https://wangbuliang.github.io/assets/avatar-placeholder.svg"; };
}

function renderSite() {
  const s = state.site;
  $("#sName").value = s.name || "";
  $("#sTitle").value = s.title || "";
  $("#sTagline").value = s.tagline || "";
  $("#sDescription").value = s.description || "";
  $("#sGreeting").value = s.greeting || "";
  $("#sHeroSubtitle").value = s.heroSubtitle || "";
  $("#sHeroLead").value = s.heroLead || "";
  $("#sAnnouncement").value = s.announcement || "";
  $("#sGithub").value = s.github || "";
  $("#sEmail").value = s.email || "";
  $("#sAvatar").value = s.avatar || "";
  renderAvatarPreview();
}

$("#sAvatar").addEventListener("input", renderAvatarPreview);
$("#sAvatarUpload").onclick = () => $("#sAvatarFile").click();
$("#sAvatarReset").onclick = () => {
  $("#sAvatar").value = "assets/avatar-character.webp";
  renderAvatarPreview();
  setDirty();
};
$("#sAvatarFile").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const rel = await uploadFile(file);
    $("#sAvatar").value = rel;
    renderAvatarPreview();
    setDirty();
    toast("头像已上传：" + rel + "，记得点「保存数据」");
  } catch (err) { toast(err.message, true); }
};

$("#saveSite").onclick = () => {
  Object.assign(state.site, {
    name: $("#sName").value.trim(),
    title: $("#sTitle").value.trim(),
    tagline: $("#sTagline").value.trim(),
    description: $("#sDescription").value.trim(),
    greeting: $("#sGreeting").value.trim(),
    heroSubtitle: $("#sHeroSubtitle").value.trim(),
    heroLead: $("#sHeroLead").value.trim(),
    announcement: $("#sAnnouncement").value.trim(),
    github: $("#sGithub").value.trim(),
    email: $("#sEmail").value.trim(),
    avatar: $("#sAvatar").value.trim()
  });
  setDirty();
  toast("个人资料已更新，记得点「保存数据」");
};

/* ---------------- 保存 / 发布 ---------------- */

async function saveLocal() {
  await api("/api/data", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state)
  });
  markSaved();
  toast("已保存到 js/data.js ✔");
  renderDashboard();
}

$("#quickSave").onclick = async () => {
  try { await saveLocal(); } catch (e) { toast(e.message, true); }
};
$("#saveOnly").onclick = async () => {
  try {
    await saveLocal();
    toast("已保存（未发布到 GitHub）");
  } catch (e) { toast(e.message, true); }
};

async function refreshGit() {
  try {
    const st = await api("/api/status");
    $("#pubBranch").textContent = st.branch || "–";
    $("#pubRemote").textContent = st.remote || "–";
    $("#pubDirty").textContent = st.dirty ? "有未提交改动" : "干净";
    $("#pubChanges").innerHTML = (st.changes || []).map((l) => `<li>${escapeHtml(l)}</li>`).join("") || '<li class="muted">没有改动</li>';
    $("#statBranch").textContent = st.branch || "–";
    $("#statDirty").textContent = st.dirty ? "有改动" : "干净";
    $("#dashLog").innerHTML = (st.log || []).map((l) => `<li>${escapeHtml(l)}</li>`).join("") || '<li class="muted">暂无提交</li>';
  } catch (e) {
    toast("读取 git 状态失败：" + e.message, true);
  }
}

$("#refreshGit").onclick = refreshGit;

$("#doPublish").onclick = async () => {
  const btn = $("#doPublish");
  btn.disabled = true;
  btn.textContent = "发布中…（首次约 10 秒）";
  $("#pubOutput").textContent = "正在保存并推送…";
  try {
    if (dirty) await saveLocal();
    const r = await api("/api/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: $("#commitMsg").value })
    });
    $("#pubOutput").textContent = r.output + "\n\n✅ 发布成功！1～2 分钟后刷新 https://wangbuliang.github.io/";
    toast("发布成功 🎉");
    $("#commitMsg").value = "";
    refreshGit();
    renderDashboard();
  } catch (e) {
    $("#pubOutput").textContent = "❌ 发布失败：\n" + e.message;
    toast("发布失败，详见输出", true);
    refreshGit();
  } finally {
    btn.disabled = false;
    btn.textContent = "🚀 保存并发布到 GitHub";
  }
};

/* ---------------- 启动 ---------------- */

loadAll()
  .then(() => {
    const v = location.hash.slice(1);
    if (v && viewTitles[v]) goto(v);
  })
  .catch((e) => toast("加载数据失败：" + e.message, true));
