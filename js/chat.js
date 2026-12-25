/* =========================================================
 * 薇尔莉特对话 —— 云端大模型转发 + 图片识别 + 多轮记忆 + 表情包
 * 点击首页火漆信封 / 人物 / 右下角头像打开对话窗口。
 * 前端负责会话管理、图片压缩、记忆持久化与渲染；
 * 人设、视觉识别、模型选择与限流由云端后台 /api/chat 完成。
 * 云端不可用时自动降级为本地离线陪聊。
 * ========================================================= */
(function () {
  "use strict";

  var CLOUD_CONFIG = {
    endpoint: "https://hamlet-blog-admin.app.workbuddy.host",
    sharecode: "3TFT6JP7OQ"
  };
  var STICKER_DIR = "assets/stickers/";
  var HISTORY_KEY = "violet-chat-history";

  // 说明：GitHub Pages 跨域调 WorkBuddy 网关会被 Origin 校验 403，
  // 因此对话改走云端后台的 /api/chat 服务器转发；
  // 人设、视觉识别、模型选择与限流兜底都在服务端完成，前端只管会话与展示。
  function $(sel) { return document.querySelector(sel); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  /* 云端彻底不可用时的本地陪聊，人设保持一致，不假装自己能看图或联网 */
  function localReply(text, hasImage, hasFile) {
    if (hasImage) {
      return "……这张照片我此刻还没能仔细看清，不愿凭空替您描摹。等能再确认时，再好好告诉您。";
    }
    if (hasFile) {
      return "……这份文件我收好了。只是这一刻还读不出正文，不愿胡乱猜给您听，稍后再陪您一起看好吗？";
    }
    var t = String(text || "").toLowerCase();
    var now = new Date();
    var timeText = now.getHours() + ":" + String(now.getMinutes()).padStart(2, "0");

    if (/^(你好|您好|嗨|哈喽|hello|hi|在吗|在不在|早上好|下午好|晚上好)/i.test(t)) {
      return "……您来了呀？正好，我刚把信纸铺好。想说什么就慢慢说，我在这儿听着。";
    }
    if (/谢谢|感谢|多谢|thanks|辛苦/.test(t)) {
      return "不必道谢。能替您把这些记下来，是我的职责……也是我愿意做的事。";
    }
    if (/再见|拜拜|bye|晚安|走了|下次见/.test(t)) {
      return pick([
        "……我送您到这里。若还有没写完的话，随时回来，我会在这里。",
        "晚安。愿您今晚的梦里，有一封不必署名的信。"
      ]);
    }
    if (/你是谁|叫什么|名字|介绍一下自己/.test(t)) {
      return "我是薇尔莉特·伊芙加登，曾替许多人把心意写成信。如今……只想为您一人写下去。";
    }
    if (/博客|网站|文章|小站| posts?|blog/.test(t)) {
      return "这里是 Violet 留下的文字。您想先读哪一篇？……我可以陪您慢慢看完。";
    }
    if (/音乐|歌|听歌|播放器/.test(t)) {
      return "那首曲子正等您点开。歌与信很像，都是把说不出口的话，轻轻交给风。";
    }
    if (/评论|留言|giscus/.test(t)) {
      return "若有话想留，写在文章下方吧；若只愿说给我听，我也替您妥帖收好。";
    }
    if (/联网|搜索|查一下|新闻|天气|实时/.test(t)) {
      return "……这一刻我无法替您查证，不愿凭空作答。等能确认时，再好好告诉您。";
    }
    if (/几点|时间|现在/.test(t)) {
      return "现在是 " + timeText + "。若夜已深，请别让眼睛太累，小傻瓜。";
    }
    if (/可爱|好看|漂亮|喜欢你|厉害|棒/.test(t)) {
      return "……被您这样认真地说出口，我竟不知该如何回信。谢谢您，我记下了。";
    }
    if (/难过|不开心|累|烦|压力|焦虑|无聊|孤单|哭/.test(t)) {
      return pick([
        "……我听懂了。您不必把话整理妥当才开口，我就在这里，听您慢慢说。",
        "辛苦了。先不必急着振作，把今天交给我就好，我替您收着。"
      ]);
    }
    if (/开心|高兴|哈哈|哈哈哈|太好了/.test(t)) {
      return "您笑了。……请让我把这个瞬间也写下来，好让它留得久一点。";
    }
    if (/操|傻逼|妈的|滚|去死|fuck|shit/.test(t)) {
      return "……这样的字句，我不愿替您写下。若有委屈，换一句话告诉我好吗？";
    }
    return pick([
      "……我在听。您说的每一句，我都会认真记在心里。",
      "请把那件事再说得详细一点好吗？我想准确地理解您的心情。",
      "嗯。即便只是这样闲谈，我也愿意一直替您写下去。",
      "……我还不太明白这算不算「爱」，但您开口时，我确实想留在这里。"
    ]);
  }

  function initChat() {
    var panel = $("#chatPanel");
    var msgs = $("#chatMsgs");
    var form = $("#chatForm");
    var input = $("#chatText");
    var sendBtn = $("#chatSend");
    var closeBtn = $("#chatClose");
    var status = $("#chatStatus");
    var imgBtn = $("#chatImgBtn");
    var imgInput = $("#chatImgInput");
    var imgPreview = $("#chatImgPreview");
    var imgThumb = $("#chatImgThumb");
    var imgClear = $("#chatImgClear");
    var voiceToggle = $("#chatVoiceToggle");
    var attachLabel = $("#chatAttachLabel");
    if (!panel || !form) return;

    var voiceEnabled = true;
    try {
      var savedVoice = localStorage.getItem("violet-voice-on");
      voiceEnabled = savedVoice === null ? true : savedVoice === "1";
    } catch (e) {}

    var busy = false;
    var lastSend = 0;
    var cooldownMs = 1200;      // 正常本地节流
    var offlineMode = false;
    var history = [];
    var pendingFile = null;
    var conversationId = "";
    try {
      conversationId = localStorage.getItem("hamlet-chat-conv") || "";
    } catch (e) { /* 隐私模式等场景忽略 */ }
    if (!conversationId) {
      conversationId = "hamlet-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem("hamlet-chat-conv", conversationId); } catch (e) {}
    }

    function textOf(content) {
      if (typeof content === "string") return content;
      if (Array.isArray(content)) {
        return content.map(function (p) { return p && p.type === "text" ? (p.text || "") : ""; }).join(" ").trim();
      }
      return "";
    }

    function saveMemory() {
      try {
        var plain = history.slice(-20).map(function (m) {
          return { role: m.role, content: (textOf(m.content) || "［图片］").slice(0, 2000) };
        });
        localStorage.setItem(HISTORY_KEY, JSON.stringify(plain));
      } catch (e) {}
    }

    function loadMemory() {
      try {
        var raw = localStorage.getItem(HISTORY_KEY);
        var arr = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(arr)) return;
        history = arr.filter(function (m) {
          return m && (m.role === "user" || m.role === "assistant") && m.content;
        }).slice(-20).map(function (m) {
          return { role: m.role, content: String(m.content).slice(0, 2000) };
        });
      } catch (e) { history = []; }
    }

    function formatSize(bytes) {
      if (!bytes) return "";
      return bytes >= 1024 * 1024
        ? (bytes / 1024 / 1024).toFixed(1) + " MB"
        : (bytes >= 1024 ? Math.round(bytes / 1024) + " KB" : bytes + " B");
    }

    function addBubble(kind, text, photo, attachment) {
      var div = document.createElement("div");
      div.className = "chat-bubble " + kind;
      if (text) div.textContent = text;
      if (photo) {
        var img = document.createElement("img");
        img.className = "chat-photo";
        img.src = photo;
        img.alt = "发送的图片";
        div.appendChild(img);
      } else if (attachment && attachment.name) {
        var chip = document.createElement("span");
        chip.className = "chat-file-chip";
        chip.textContent = "📎 " + attachment.name + (attachment.size ? " · " + formatSize(attachment.size) : "");
        div.appendChild(chip);
      }
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
      return div;
    }

    function addSticker(name) {
      if (!name || !/^[a-z]+$/.test(name)) return;
      var img = document.createElement("img");
      img.className = "chat-sticker";
      img.src = STICKER_DIR + "sticker-" + name + ".webp";
      img.alt = "薇尔莉特的表情包";
      img.loading = "lazy";
      msgs.appendChild(img);
      msgs.scrollTop = msgs.scrollHeight;
    }

    /* ---------- 专属克隆音色（本机 IndexTTS 2.5）+ 浏览器语音兜底 ---------- */
    var voiceBase = "";
    var voiceProbeAt = 0;
    var voiceAudio = null;
    var voiceToken = 0;
    var VOICE_CANDIDATES = ["http://127.0.0.1:8787", "http://192.168.0.105:8787"];

    function probeClonedVoice(force) {
      if (voiceBase) return Promise.resolve(voiceBase);
      var now = Date.now();
      if (!force && now - voiceProbeAt < 15000) return Promise.resolve("");
      voiceProbeAt = now;
      var list = VOICE_CANDIDATES.slice();
      if (location.protocol === "http:" && location.hostname) {
        list.unshift("http://" + location.hostname + ":8787");
        if (location.port === "8787") list.unshift(location.origin);
      }
      function tryOne(i) {
        if (i >= list.length) return Promise.resolve("");
        var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 900) : null;
        var opts = { cache: "no-store", headers: { "X-Violet-TTS": "1" } };
        if (ctrl) opts.signal = ctrl.signal;
        return fetch(list[i] + "/health", opts)
          .then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .then(function (d) {
            if (timer) clearTimeout(timer);
            if (d && d.ok) { voiceBase = list[i]; return voiceBase; }
            return tryOne(i + 1);
          })
          .catch(function () {
            if (timer) clearTimeout(timer);
            return tryOne(i + 1);
          });
      }
      return tryOne(0);
    }

    function stopSpeaking() {
      voiceToken++;
      if (voiceAudio) {
        try { voiceAudio.pause(); } catch (e) {}
        voiceAudio = null;
      }
      if (window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
      }
    }

    var preferredVoice = null;
    function pickVoice() {
      if (preferredVoice) return preferredVoice;
      if (!window.speechSynthesis) return null;
      var list = window.speechSynthesis.getVoices() || [];
      if (!list.length) return null;
      var zh = list.filter(function (v) {
        return /^zh/i.test(v.lang || "") || /中文|普通话|chinese/i.test(v.name || "");
      });
      var prefer = ["xiaoxiao", "xiaoyi", "huihui", "tingting", "yaoyao", "google 普通话", "zh-cn"];
      for (var k = 0; k < prefer.length; k++) {
        for (var i = 0; i < zh.length; i++) {
          if ((zh[i].name || "").toLowerCase().indexOf(prefer[k]) >= 0) {
            preferredVoice = zh[i];
            return preferredVoice;
          }
        }
      }
      preferredVoice = zh[0] || null;
      return preferredVoice;
    }
    if (window.speechSynthesis && window.speechSynthesis.addEventListener) {
      window.speechSynthesis.addEventListener("voiceschanged", function () { preferredVoice = null; });
    }

    var BROWSER_TONE = {
      gentle: [1.14, 0.96],
      warm:   [1.18, 0.98],
      happy:  [1.24, 1.04],
      care:   [1.12, 0.90],
      shy:    [1.20, 0.93],
      sad:    [1.02, 0.86]
    };
    function speakBrowser(clean, emotion) {
      if (!voiceEnabled || !window.speechSynthesis) return;
      try {
        var u = new SpeechSynthesisUtterance(clean);
        var v = pickVoice();
        if (v) u.voice = v;
        u.lang = (v && v.lang) || "zh-CN";
        var tone = BROWSER_TONE[emotion] || BROWSER_TONE.gentle;
        u.pitch = tone[0];
        u.rate = tone[1];
        u.volume = 1;
        window.speechSynthesis.speak(u);
      } catch (e) {}
    }

    function speak(text, emotion) {
      if (!voiceEnabled || !text) return;
      var clean = String(text).replace(/\[\[sticker:[a-z]+\]\]/g, "").replace(/［[^］]*］/g, "").trim();
      if (!clean) return;
      stopSpeaking();
      var myToken = voiceToken;
      probeClonedVoice(false).then(function (base) {
        if (!base || myToken !== voiceToken || !voiceEnabled) {
          if (!base) speakBrowser(clean, emotion);
          return;
        }
        if (status) status.textContent = "正在为您念这封信…";
        return fetch(base + "/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Violet-TTS": "1" },
          body: JSON.stringify({ text: clean, emotion: emotion || "auto" })
        }).then(function (r) {
          if (!r.ok) throw new Error("tts failed");
          return r.blob();
        }).then(function (blob) {
          if (myToken !== voiceToken || !voiceEnabled) return;
          var url = URL.createObjectURL(blob);
          var a = new Audio(url);
          voiceAudio = a;
          function done() {
            try { URL.revokeObjectURL(url); } catch (e) {}
            if (voiceAudio === a) voiceAudio = null;
            if (status) status.textContent = "在线 · 陪聊中";
          }
          a.onended = done;
          a.onerror = function () {
            done();
            if (myToken === voiceToken) speakBrowser(clean, emotion);
          };
          a.play().catch(function () {
            done();
            speakBrowser(clean, emotion);
          });
        }).catch(function () {
          if (myToken === voiceToken) speakBrowser(clean, emotion);
        });
      });
    }

    function addReplay(parent, text, emotion) {
      if (!text || (!window.speechSynthesis && !voiceBase)) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chat-replay";
      btn.textContent = "♪ 再念一遍";
      btn.addEventListener("click", function () { speak(text, emotion); });
      parent.appendChild(btn);
    }

    function addNote(parent, text) {
      var div = document.createElement("div");
      div.style.cssText = "margin-top:7px;font-size:11px;line-height:1.5;opacity:.65;word-break:break-all";
      div.textContent = text;
      parent.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
      return div;
    }

    var restored = false;
    function openChat() {
      panel.hidden = false;
      if (!restored) {
        restored = true;
        loadMemory();
        if (!msgs.childElementCount) {
          var hello = "……您来了呀？正好，我刚把信纸铺好。想说什么就慢慢说，我在这儿听着。";
          addReplay(addBubble("bot", hello), hello, "warm");
          speak(hello, "warm");
        } else if (history.length) {
          var recent = history.slice(-8);
          for (var i = 0; i < recent.length; i++) {
            var isBot = recent[i].role === "assistant";
            var bubble = addBubble(isBot ? "bot" : "user", textOf(recent[i].content));
            if (isBot) addReplay(bubble, textOf(recent[i].content));
          }
          status.textContent = "在线 · 陪聊中";
        }
      }
      if (voiceToggle) voiceToggle.classList.toggle("is-off", !voiceEnabled);
      setTimeout(function () { input.focus(); }, 60);
    }

    /* 区分：频率限流（可退避重试）与额度/资源点耗尽（重试无用） */
    function isRateLimited(err) {
      return !!err && (err.code === "quota_rate_limited" || err.status === 429);
    }

    function isQuotaExhausted(err) {
      return !!err && err.code && err.code.indexOf("quota_") === 0 && !isRateLimited(err);
    }

    function isRetryable(err) {
      if (!err) return false;
      if (isRateLimited(err)) return true;
      if (err.code === "gateway_network_error" || err.code === "gateway_unavailable") return true;
      if (err.code && err.code.indexOf("model_") === 0) return true;
      if (err.status && err.status >= 500) return true;
      // fetch 层网络失败（如 CORS 拦截、断网）
      if (!err.code && err.name === "TypeError") return true;
      return false;
    }

    // 把后端真实错误码 / HTTP 状态拼出来，便于定位限流、额度或鉴权问题
    function diagnosticText(err) {
      if (!err) return "";
      var parts = [];
      if (err.status) parts.push("HTTP " + err.status);
      if (err.code) parts.push("错误码：" + err.code);
      return parts.length ? "云端状态：" + parts.join(" · ") : "";
    }

    function wait(ms) {
      return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    function enterOffline(bot, err, text, hasImage, hasFile) {
      offlineMode = true;
      status.textContent = "离线陪聊中 · 云端暂不可用";
      bot.classList.remove("pending");
      bot.textContent = localReply(text, hasImage, hasFile);
      var hint = "（云端模型暂时不可用，当前为本地陪聊；下次发送会自动重连）";
      var diag = diagnosticText(err);
      addNote(bot, hint + (diag ? "\n" + diag : ""));
      if (hasImage) addSticker("think");
      addReplay(bot, bot.textContent);
      speak(bot.textContent, "care");
      if (isRateLimited(err)) cooldownMs = 6000; // 撞到限流就拉长本地冷却，避免继续打满配额
    }

    /* 图片压缩：最大边 960，JPEG 压缩，尽量控制在 300KB 内 */
    function compressImage(file) {
      return new Promise(function (resolve, reject) {
        if (!file || !/^image\//.test(file.type || "")) {
          reject(new Error("请选择图片文件"));
          return;
        }
        if (file.size > 15 * 1024 * 1024) {
          reject(new Error("图片太大，请先裁小一些"));
          return;
        }
        var reader = new FileReader();
        reader.onerror = function () { reject(new Error("读取图片失败")); };
        reader.onload = function () {
          var image = new Image();
          image.onerror = function () { reject(new Error("图片格式无法识别")); };
          image.onload = function () {
            var scale = Math.min(1, 960 / Math.max(image.width, image.height));
            var w = Math.max(1, Math.round(image.width * scale));
            var h = Math.max(1, Math.round(image.height * scale));
            var canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext("2d");
            ctx.fillStyle = "#fffdf8";
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(image, 0, 0, w, h);
            var q = 0.78;
            var data = canvas.toDataURL("image/jpeg", q);
            while (data.length > 1500000 && q > 0.45) {
              q -= 0.12;
              data = canvas.toDataURL("image/jpeg", q);
            }
            if (data.length > 1500000) {
              canvas.width = Math.round(w * 0.7);
              canvas.height = Math.round(h * 0.7);
              ctx = canvas.getContext("2d");
              ctx.fillStyle = "#fffdf8";
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
              data = canvas.toDataURL("image/jpeg", 0.6);
            }
            resolve(data);
          };
          image.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    var TEXT_EXTS = /\.(txt|md|markdown|csv|json|xml|html?|css|js|ts|jsx|tsx|py|java|c|cpp|h|go|rs|php|rb|sh|bat|sql|yml|yaml|toml|ini|conf|log|rtf|svg|srt|lrc)$/i;

    function setPendingFile(file) {
      pendingFile = file || null;
      if (pendingFile) {
        if (pendingFile.kind === "image") {
          imgThumb.src = pendingFile.dataUrl;
          imgThumb.hidden = false;
          attachLabel.textContent = pendingFile.name + " · 图片（可附一句话）";
        } else {
          imgThumb.removeAttribute("src");
          imgThumb.hidden = true;
          var sizeTxt = pendingFile.size ? " · " + formatSize(pendingFile.size) : "";
          attachLabel.textContent = "📎 " + pendingFile.name + sizeTxt + (pendingFile.text ? " · 已读出正文" : " · 已附上文件");
        }
        imgPreview.hidden = false;
      } else {
        imgThumb.removeAttribute("src");
        imgThumb.hidden = true;
        imgPreview.hidden = true;
        attachLabel.textContent = "可附一句话，或直接发送图片 / 文件";
      }
    }

    function readTextFile(file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onerror = function () { reject(new Error("读取文件失败")); };
        reader.onload = function () {
          resolve(String(reader.result || "").slice(0, 4000));
        };
        reader.readAsText(file, "utf-8");
      });
    }

    function handleFile(file) {
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) {
        addBubble("sys", "这个文件有点大呀，请选 8 MB 以内的～");
        return;
      }
      var name = file.name || "未命名文件";
      var type = file.type || "";
      if (/^image\//.test(type) || /\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(name)) {
        compressImage(file).then(function (dataUrl) {
          setPendingFile({ kind: "image", name: name, type: type, size: file.size, dataUrl: dataUrl });
        }).catch(function (e) {
          addBubble("sys", e.message || "这张图片无法发送");
        });
        return;
      }
      var base = { name: name, type: type, size: file.size };
      if (/^text\//.test(type) || TEXT_EXTS.test(name)) {
        readTextFile(file).then(function (text) {
          setPendingFile({ kind: "text", name: name, type: type, size: file.size, text: text });
        }).catch(function () {
          setPendingFile({ kind: "binary", name: name, type: type, size: file.size });
        });
      } else {
        setPendingFile({ kind: "binary", name: name, type: type, size: file.size });
      }
    }

    /* 发送给服务端的历史：仅最新一条用户消息带图片，旧图片转占位文本 */
    function compactHistory() {
      var lastUser = -1;
      for (var i = history.length - 1; i >= 0; i--) {
        if (history[i].role === "user") { lastUser = i; break; }
      }
      return history.slice(-20).map(function (m, idx) {
        if (typeof m.content === "string") return { role: m.role, content: m.content };
        if (!Array.isArray(m.content)) return { role: m.role, content: "" };
        if (idx !== lastUser) {
          return { role: m.role, content: (textOf(m.content) + " ［此前发过一张图片］").trim() };
        }
        return { role: m.role, content: m.content };
      });
    }

    function send(text, attachment) {
      var now = Date.now();
      if (busy) return;
      if (now - lastSend < cooldownMs) {
        addBubble("sys", "稍微等等再说下一句～");
        return;
      }
      busy = true;
      lastSend = now;
      sendBtn.disabled = true;
      var imageData = attachment && attachment.kind === "image" ? attachment.dataUrl : "";
      var fileInfo = attachment && attachment.kind !== "image" ? attachment : null;
      status.textContent = imageData ? "正在看您发来的图片…" : (fileInfo ? "正在读您发来的文件…" : "正在思考…");

      var userMsgText = text || (imageData ? "［图片］" : (fileInfo ? "［发送了文件「" + fileInfo.name + "」］" : ""));
      addBubble("user", text, imageData, fileInfo);
      var userContent = imageData
        ? [
            { type: "text", text: userMsgText },
            { type: "image_url", image_url: { url: imageData } }
          ]
        : userMsgText;
      history.push({ role: "user", content: userContent });
      if (history.length > 20) history.splice(0, history.length - 20);
      saveMemory();

      var bot = addBubble("bot", "");
      bot.classList.add("pending");

      function requestOnce() {
        var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
        var timer = controller ? setTimeout(function () { controller.abort(); }, 60000) : null;
        var body = {
          messages: compactHistory(),
          conversationId: conversationId
        };
        if (fileInfo) {
          body.attachment = {
            name: fileInfo.name,
            type: fileInfo.type || "",
            size: fileInfo.size || 0,
            kind: fileInfo.kind,
            text: fileInfo.text || ""
          };
        }

        return fetch(CLOUD_CONFIG.endpoint + "/api/chat?sharecode=" + CLOUD_CONFIG.sharecode, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller ? controller.signal : undefined
        }).then(function (resp) {
          return resp.json().then(function (d) {
            if (timer) clearTimeout(timer);
            if (!resp.ok || !d.ok) {
              var err = new Error(d.error || ("HTTP " + resp.status));
              err.status = resp.status;
              if (d.cooldown) err.code = "rate_limited";
              throw err;
            }
            return d;
          });
        }, function (err) {
          if (timer) clearTimeout(timer);
          throw err;
        });
      }

      function run() {
        var attempt = 0;
        function step() {
          if (attempt > 0) status.textContent = "网络有点抖，正在重试…";

          return requestOnce().then(function (d) {
            var answer = d.reply || "";
            bot.classList.remove("pending");
            offlineMode = false;
            cooldownMs = 1200;
            if (!answer) {
              bot.textContent = "……我刚刚卡住了，重新问我一次吧";
            } else {
              bot.textContent = answer;
              history.push({ role: "assistant", content: answer });
              if (history.length > 20) history.splice(0, history.length - 20);
              if (d.sticker) addSticker(d.sticker);
              addReplay(bot, answer, d.emotion);
              speak(answer, d.emotion);
              saveMemory();
            }
            status.textContent = "在线 · 陪聊中";
          }).catch(function (err) {
            if (bot.textContent) {
              bot.classList.remove("pending");
              bot.textContent = bot.textContent + "\n（连接中断，回复可能不完整，可重新问一次）";
              addNote(bot, diagnosticText(err));
              status.textContent = "在线 · 陪聊中";
              throw err;
            }
            if (isRetryable(err) && attempt === 0) {
              attempt = 1;
              return wait(1500).then(step);
            }
            if (isQuotaExhausted(err)) {
              enterOffline(bot, err, text, !!imageData, !!fileInfo);
              throw err;
            }
            bot.classList.remove("pending");
            bot.textContent = err && err.name === "AbortError" ? "想太久了，再问我一次吧～" : "刚刚走神了，再说一遍好吗？";
            addNote(bot, diagnosticText(err));
            status.textContent = "在线 · 陪聊中";
            throw err;
          });
        }
        return step();
      }

      run().catch(function () {
        // 错误已在上面的分支中展示，这里只负责收尾
      }).then(function () {
        busy = false;
        sendBtn.disabled = false;
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = input.value.trim().slice(0, 500);
      var att = pendingFile;
      if (!text && !att) return;
      input.value = "";
      setPendingFile(null);
      send(text, att);
    });

    if (imgBtn && imgInput) {
      imgBtn.addEventListener("click", function () { imgInput.click(); });
      imgInput.addEventListener("change", function () {
        var list = imgInput.files || [];
        for (var i = 0; i < list.length; i++) handleFile(list[i]);
        imgInput.value = "";
      });
    }
    if (imgClear) imgClear.addEventListener("click", function () { setPendingFile(null); });

    if (voiceToggle) {
      voiceToggle.addEventListener("click", function () {
        voiceEnabled = !voiceEnabled;
        voiceToggle.classList.toggle("is-off", !voiceEnabled);
        try { localStorage.setItem("violet-voice-on", voiceEnabled ? "1" : "0"); } catch (e) {}
        if (!voiceEnabled) stopSpeaking();
        addBubble("sys", voiceEnabled ? "已开启语音播报" : "已关闭语音播报");
        if (voiceEnabled) probeClonedVoice(true);
      });
    }
    /* 页面空闲时提前探测本机专属音色，避免首次朗读等待 */
    setTimeout(function () {
      probeClonedVoice(false).then(function (base) {
        if (!base) return;
        if (voiceToggle) voiceToggle.title = "薇尔莉特专属音色已连接";
        if (status && /自动手记人偶/.test(status.textContent)) {
          status.textContent = "自动手记人偶 · 专属音色已就绪";
        }
      });
    }, 400);

    panel.addEventListener("paste", function (e) {
      if (panel.hidden) return;
      var items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (var i = 0; i < items.length; i++) {
        if (items[i].kind === "file") {
          var file = items[i].getAsFile();
          if (file) { e.preventDefault(); handleFile(file); return; }
        }
      }
    });
    panel.addEventListener("dragover", function (e) {
      if (panel.hidden) return;
      if (e.dataTransfer && Array.prototype.some.call(e.dataTransfer.types || [], function (t) { return t === "Files"; })) {
        e.preventDefault();
      }
    });
    panel.addEventListener("drop", function (e) {
      if (panel.hidden) return;
      var files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length) {
        e.preventDefault();
        for (var i = 0; i < files.length; i++) handleFile(files[i]);
      }
    });

    closeBtn.addEventListener("click", function () { stopSpeaking(); panel.hidden = true; });

    var figure = document.querySelector("#hero .hero-figure");
    if (figure) figure.addEventListener("click", openChat);
    var comic = $("#heroComic");
    if (comic) {
      comic.addEventListener("click", openChat);
      comic.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openChat(); }
      });
    }
    if (figure) figure.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openChat(); } });
    var mascot = $("#mascot");
    if (mascot) mascot.addEventListener("click", openChat);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initChat);
  } else {
    initChat();
  }
})();
