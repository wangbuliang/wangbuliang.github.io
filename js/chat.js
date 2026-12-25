/* =========================================================
 * 薇尔莉特对话 —— 云端大模型直连（SSE 流式）+ 本地兜底陪聊
 * 点击首页人物 / 右下角吉祥物打开对话窗口。
 * 说明：前端只负责会话管理、多轮上下文与流式渲染；
 * 真正的模型能力、限流与额度由 WorkBuddy 云服务控制。
 * 云端限流 / 额度耗尽 / 断网时，自动降级为本地离线陪聊，
 * 保证人物对话不会卡死，并在气泡中明确标注离线状态。
 * ========================================================= */
(function () {
  "use strict";

  var CLOUD_CONFIG = {
    endpoint: "https://hamlet-blog-admin.app.workbuddy.host",
    sharecode: "3TFT6JP7OQ"
  };

  // 说明：GitHub Pages 跨域调 WorkBuddy 网关会被 Origin 校验 403，
  // 因此对话改走云端后台的 /api/chat 服务器转发；
  // 人设、模型选择与限流兜底都在服务端完成，前端只管会话与展示。
  function $(sel) { return document.querySelector(sel); }

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  /* 云端彻底不可用时的本地陪聊，人设保持一致，不假装自己能联网或调用工具 */

  function localReply(text) {
    var t = String(text || "").toLowerCase();
    var now = new Date();
    var timeText = now.getHours() + ":" + String(now.getMinutes()).padStart(2, "0");

    if (/^(你好|您好|嗨|哈喽|hello|hi|在吗|在不在|早上好|下午好|晚上好)/i.test(t)) {
      return "……您来了。我是薇尔莉特，自动手记人偶。今天有什么想对我说的吗？";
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
      return "我是薇尔莉特·伊芙加登，自动手记人偶。曾替许多人把心意写成信，如今只想为您一人书写。";
    }
    if (/博客|网站|文章|小站| posts?|blog/.test(t)) {
      return "这里是 Hamlet 留下的文字。您想先读哪一篇？……我可以陪您慢慢看完。";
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
    if (!panel || !form) return;

    var busy = false;
    var lastSend = 0;
    var cooldownMs = 1200;      // 正常本地节流
    var offlineMode = false;
    var history = [];
    var conversationId = "";
    try {
      conversationId = localStorage.getItem("hamlet-chat-conv") || "";
    } catch (e) { /* 隐私模式等场景忽略 */ }
    if (!conversationId) {
      conversationId = "hamlet-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem("hamlet-chat-conv", conversationId); } catch (e) {}
    }

    function addBubble(kind, text) {
      var div = document.createElement("div");
      div.className = "chat-bubble " + kind;
      div.textContent = text;
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
      return div;
    }

    function addNote(parent, text) {
      var div = document.createElement("div");
      div.style.cssText = "margin-top:7px;font-size:11px;line-height:1.5;opacity:.65;word-break:break-all";
      div.textContent = text;
      parent.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
      return div;
    }

    function openChat() {
      panel.hidden = false;
      if (!msgs.childElementCount) {
        addBubble("bot", "……您找我吗？我是薇尔莉特，自动手记人偶。");
      }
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

    // 鉴权 / 登录 / 能力关闭 / 额度耗尽：换模型也没有意义，不做降级
    function canSwitchModel(err) {
      if (!err) return false;
      if (err.name === "AbortError") return false;
      if (isQuotaExhausted(err)) return false;
      if (err.code === "login_required" || err.code === "capability_disabled") return false;
      if (err.code && err.code.indexOf("auth_") === 0) return false;
      return true;
    }

    // 把后端真实错误码 / HTTP 状态拼出来，便于定位限流、额度或鉴权问题
    function diagnosticText(err) {
      if (!err) return "";
      var parts = [];
      if (err.status) parts.push("HTTP " + err.status);
      if (err.code) parts.push("错误码：" + err.code);
      return parts.length ? "云端状态：" + parts.join(" · ") : "";
    }

    /* 解析 SSE 流：data: {...} 逐块回调 */
    function readSSE(resp, onText) {
      var reader = resp.body.getReader();
      var decoder = new TextDecoder("utf-8");
      var buffer = "";
      var answer = "";

      function handleLine(line) {
        if (!line || line.charAt(0) !== "{") return;
        var chunk;
        try { chunk = JSON.parse(line); } catch (e) { return; }
        if (chunk.error) {
          var err = new Error(chunk.error.message || "model error");
          err.code = chunk.error.code;
          throw err;
        }
        var delta = chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
        if (delta && delta.content) {
          answer += delta.content;
          onText(answer);
        }
      }

      function step() {
        return reader.read().then(function (r) {
          if (r.done) {
            buffer += decoder.decode();
            if (buffer.trim()) handleLine(buffer.trim());
            return answer;
          }
          buffer += decoder.decode(r.value, { stream: true });
          var lines = buffer.split("\n");
          buffer = lines.pop();
          for (var i = 0; i < lines.length; i++) {
            var line = lines[i].replace(/\r$/, "").trim();
            if (!line || line.indexOf("data:") !== 0) continue;
            var payload = line.slice(5).trim();
            if (payload === "[DONE]") return answer;
            handleLine(payload);
          }
          return step();
        });
      }
      return step();
    }

    function wait(ms) {
      return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    function enterOffline(bot, err, text) {
      offlineMode = true;
      status.textContent = "离线陪聊中 · 云端暂不可用";
      bot.classList.remove("pending");
      bot.textContent = localReply(text);
      var hint = "（云端模型暂时不可用，当前为本地陪聊；下次发送会自动重连）";
      var diag = diagnosticText(err);
      addNote(bot, hint + (diag ? "\n" + diag : ""));
      if (isRateLimited(err)) cooldownMs = 6000; // 撞到限流就拉长本地冷却，避免继续打满配额
    }

    function send(text) {
      var now = Date.now();
      if (busy) return;
      if (now - lastSend < cooldownMs) {
        addBubble("sys", "稍微等等再说下一句～");
        return;
      }
      busy = true;
      lastSend = now;
      sendBtn.disabled = true;
      status.textContent = "正在思考…";
      addBubble("user", text);
      history.push({ role: "user", content: text });
      if (history.length > 12) history.splice(0, history.length - 12);

      var bot = addBubble("bot", "");
      bot.classList.add("pending");

      function requestOnce() {
        var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
        var timer = controller ? setTimeout(function () { controller.abort(); }, 60000) : null;

        return fetch(CLOUD_CONFIG.endpoint + "/api/chat?sharecode=" + CLOUD_CONFIG.sharecode, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history.slice() }),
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
            return d.reply || "";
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

          return requestOnce().then(function (answer) {
            bot.classList.remove("pending");
            offlineMode = false;
            cooldownMs = 1200;
            if (!answer) {
              bot.textContent = "……我刚刚卡住了，重新问我一次吧";
            } else {
              bot.textContent = answer;
              history.push({ role: "assistant", content: answer });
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
              enterOffline(bot, err, text);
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
      if (!text) return;
      input.value = "";
      send(text);
    });
    closeBtn.addEventListener("click", function () { panel.hidden = true; });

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
