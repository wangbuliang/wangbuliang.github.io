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
  // 后台「人物管理」写入 js/data.js 的配置；缺省时沿用内置默认
  var MASCOT = window.MASCOT || {};
  var DEFAULT_GREETING = "……您来了呀？正好，我刚把信纸铺好。想说什么就慢慢说，我在这儿听着。";
  var DEFAULT_BEDTIME = [
    "……都十一点了呀。再不闭眼，信纸都要替您打起哈欠了；先把今天放下，我替您收好。",
    "夜深了呀。您再不睡，我怕是要把「晚安」写成一封正式的信，盖好火漆递到枕边了。",
    "……十一点了呀，连樱花都歇了。您乖乖躺好，明早我再替您把第一句写好。"
  ];
  var STICKER_DIR = "assets/stickers/";
  var CUSTOM_STICKERS_KEY = "violet-custom-stickers";
  /* 她本人的照片（仅得体正装/礼服插画；访客明确索要才发送） */
  var PHOTO_DIR = "assets/photos/";
  var SELF_PHOTOS = {
    "1": "violet-photo-1.webp", "2": "violet-photo-2.webp", "3": "violet-photo-3.webp",
    "4": "violet-photo-4.webp", "5": "violet-photo-5.webp", "6": "violet-photo-6.webp",
    "7": "violet-photo-7.webp", "8": "violet-photo-8.webp", "9": "violet-photo-9.webp"
  };
  /* 新版 20 张情绪表情包（含 5 张动图），按语义精确匹配，绝不错配 */
  var STICKER_FILES = {
    sparkle: "st-sparkle.webp", giggle: "st-giggle.webp", tearyjoy: "st-tearyjoy.webp",
    hugbear: "st-hugbear.webp", wink: "st-wink.webp", smug: "st-smug.webp",
    tease: "st-tease.webp", doge: "st-doge.webp", blush: "st-blush.webp",
    flustered: "st-flustered.webp", shymile: "st-shymile.webp", tsundere: "st-tsundere.webp",
    pat: "st-pat.webp", deadpan: "st-deadpan.webp", shock: "st-shock.webp",
    disbelief: "st-disbelief.webp", blank: "st-blank.webp", helpless: "st-helpless.webp",
    pitiful: "st-pitiful.webp", goofy: "st-goofy.webp",
    /* B站专栏 25 张亚托莉花嫁动图（去重后新增 20 张） */
    shade: "st-shade.webp", heart: "st-heart.webp", bigsmile: "st-bigsmile.webp",
    shycover: "st-shycover.webp", peek: "st-peek.webp", ok: "st-ok.webp",
    typing: "st-typing.webp", nook: "st-nook.webp", starwant: "st-starwant.webp",
    dizzy: "st-dizzy.webp", bonk: "st-bonk.webp", spiral: "st-spiral.webp",
    cheer: "st-cheer.webp", puff: "st-puff.webp", work: "st-work.webp",
    photo: "st-photo.webp", calm: "st-calm.webp", shrug: "st-shrug.webp",
    closedsmile: "st-closedsmile.webp", sleepy: "st-sleepy.webp",
    hello: "sticker-hello.webp", note: "sticker-note.webp", thanks: "sticker-thanks.webp",
    listen: "sticker-listen.webp", think: "sticker-think.webp", night: "sticker-night.webp",
    hug: "sticker-hug.webp", letter: "sticker-letter.webp"
  };
  /* 离线时的本地情绪识别，顺序与服务端一致（先接住委屈，再分辨喜悦） */
  var LOCAL_STICKERS = [
    ["sleepy",    /晚安|困了|想睡|好困|睡觉|钻被窝|要睡了/],
    ["typing",    /写信|回信|记下来|记住|写下来|笔记|替我写/],
    ["work",      /工作|加班|办公|学习|作业|写代码|开会|赶稿/],
    ["photo",     /拍照|拍张|照片|自拍|留念|发图|图片/],
    ["ok",        /好吗|好不好|可以吗|行不行|答应|成交|OK|ok|听你的|没问题/],
    ["nook",      /不许|不准|不要|不行|别闹|才不|拒绝|禁止/],
    ["cheer",     /恭喜|祝贺|成功了|通过了|拿到|考过|升职|太棒|赢了/],
    ["heart",     /爱你|喜欢你|想你|心动|谢谢|贴贴|抱抱|心意/],
    ["pat",       /难过|委屈|不舒服|撑不住|抱抱|陪陪|安慰|哄我|想哭|不开心|累了|辛苦|生病|心情不好/],
    ["hugbear",   /晚安|睡吧|夜深|安心|陪我|抱|温柔|陪着|睡不着|梦里/],
    ["shymile",   /想你|喜欢你|爱你|心动|靠近|亲|小傻瓜|乖/],
    ["flustered", /夸|漂亮|好看|可爱|喜欢你|厉害|真棒|害羞|撩|调戏/],
    ["blush",     /喜欢|心动|偷偷|悄悄|想你|牵手|靠近|亲爱的/],
    ["tsundere",  /色狗|正人君子|嘴硬|装|逗你|调戏/],
    ["tearyjoy",  /谢谢|感动|辛苦了|一直陪|懂我|理解|终于|重逢/],
    ["sparkle",   /太好了|惊喜|好耶|真棒|收到|好消息|厉害|喜欢|开心|漂亮/],
    ["giggle",    /哈哈|可笑|好玩|有趣|笑话|开心|吃|点心|零食/],
    ["wink",      /哎嘿|调皮|逗|猜|秘密|听话|嘘|小傻瓜/],
    ["smug",      /我猜|早知道|被我说中|嘿嘿|得意|赢|打赌/],
    ["tease",     /在吗|干嘛|忙不忙|怎么不回|装睡|敷衍|忽悠|骗|捉弄/],
    ["doge",      /玩梗|梗|哈哈哈|离谱|笑死|打工|摆烂|摸鱼/],
    ["deadpan",   /又熬夜|又不睡|又没吃|敷衍|糊弄|骗我|不听话|迟到|放鸽子/],
    ["shock",     /什么|啊？|居然|竟然|真的假的|吓|天哪|震惊|不会吧/],
    ["disbelief", /离谱|扯|胡说|真假|怎么可能|太夸张|不是吧/],
    ["pitiful",   /可怜|委屈|没人理|孤单|饿|惨|求哄|撒娇|装可怜/],
    ["helpless",  /没招|没办法|无奈|拿你|算了|随你|倔|不听|头疼/],
    ["blank",     /？|\?\?|嗯？|发呆|愣|听不懂|不明白|啥|不清楚/],
    ["goofy",     /跑|溜|逃|摆烂|不想动|犯傻|搞怪|车/]
  ];
  function pickLocalSticker(text, reply, hasImage) {
    var t = String(text || "") + " " + String(reply || "");
    if (hasImage && !/\S/.test(String(text || ""))) return "blank";
    for (var i = 0; i < LOCAL_STICKERS.length; i++) {
      if (LOCAL_STICKERS[i][1].test(t)) return LOCAL_STICKERS[i][0];
    }
    return "hugbear";
  }
  /* 动态表情包：给薇尔莉特发来表情包后，她自动收录并同步到自己的表情包库 */
  function mergeCustomStickers(list) {
    if (!Array.isArray(list)) return;
    list.forEach(function (s) {
      if (s && /^[a-z][a-z0-9_]*$/.test(String(s.id || "")) && /^[A-Za-z0-9_.-]+\.(png|jpg|jpeg|gif|webp)$/.test(String(s.file || ""))) {
        STICKER_FILES[s.id] = s.file;
      }
    });
    try { localStorage.setItem(CUSTOM_STICKERS_KEY, JSON.stringify(list.slice(0, 120))); } catch (e) {}
  }
  function loadCustomStickers() {
    try {
      var cached = JSON.parse(localStorage.getItem(CUSTOM_STICKERS_KEY) || "[]");
      mergeCustomStickers(cached);
    } catch (e) {}
    getJSON(CLOUD_CONFIG.endpoint + "/api/stickers?sharecode=" + CLOUD_CONFIG.sharecode, 6000)
      .then(function (d) { if (d && d.ok) mergeCustomStickers(d.custom || []); })
      .catch(function () {});
  }
  /* 人物照片：后台可增删替换，前台同步清单 */
  function loadPersonaPhotos() {
    getJSON(CLOUD_CONFIG.endpoint + "/api/persona/photos?sharecode=" + CLOUD_CONFIG.sharecode, 6000)
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.photos) || !d.photos.length) return;
        var map = {};
        d.photos.forEach(function (p) {
          if (p && p.id && p.file) map[String(p.id)] = String(p.file);
        });
        if (Object.keys(map).length) SELF_PHOTOS = map;
      })
      .catch(function () {});
  }
  var HISTORY_KEY = "violet-chat-history";
  var CITY_KEY = "violet-city";
  var ENV_KEY = "violet-env-cache";
  var BEDTIME_KEY = "violet-bedtime-date";
  var VOICE_BASE_KEY = "violet-voice-base";

  // WMO 天气代码 → 简短中文
  var WEATHER_CODES = {
    0: "晴", 1: "大致晴朗", 2: "局部多云", 3: "阴",
    45: "有雾", 48: "雾凇",
    51: "毛毛雨", 53: "小雨", 55: "中雨", 56: "冻雨", 57: "冻雨",
    61: "小雨", 63: "中雨", 65: "大雨", 66: "冻雨", 67: "冻雨",
    71: "小雪", 73: "中雪", 75: "大雪", 77: "雪粒",
    80: "阵雨", 81: "阵雨", 82: "强阵雨", 85: "阵雪", 86: "阵雪",
    95: "雷雨", 96: "雷雨伴冰雹", 99: "强雷雨"
  };

  var BEDTIME_LINES = (MASCOT.bedtimeLines && MASCOT.bedtimeLines.length)
    ? MASCOT.bedtimeLines.slice(0, 20) : DEFAULT_BEDTIME.slice();

  var envState = { city: null, weather: "", shortWeather: "", weatherRaw: null, at: 0, ipTried: false };

  // 说明：GitHub Pages 跨域调 WorkBuddy 网关会被 Origin 校验 403，
  // 因此对话改走云端后台的 /api/chat 服务器转发；
  // 人设、视觉识别、模型选择与限流兜底都在服务端完成，前端只管会话与展示。
  function $(sel) { return document.querySelector(sel); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function getJSON(url, ms) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 5000) : null;
    var opts = { cache: "no-store" };
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(url, opts).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }, function (e) {
      if (timer) clearTimeout(timer);
      throw e;
    });
  }

  function loadCity() {
    if (envState.city) return envState.city;
    try {
      var raw = localStorage.getItem(CITY_KEY);
      if (raw) {
        var c = JSON.parse(raw);
        if (c && isFinite(Number(c.lat)) && isFinite(Number(c.lon))) {
          envState.city = { name: String(c.name || "附近").slice(0, 24), lat: Number(c.lat), lon: Number(c.lon) };
          return envState.city;
        }
      }
      var cached = localStorage.getItem(ENV_KEY);
      if (cached) {
        var e = JSON.parse(cached);
        if (e && e.weather) {
          envState.weather = String(e.weather).slice(0, 120);
          envState.at = Number(e.at) || 0;
        }
      }
    } catch (e) {}
    return envState.city;
  }

  function saveEnv() {
    try {
      localStorage.setItem(ENV_KEY, JSON.stringify({ weather: envState.weather, at: envState.at }));
    } catch (e) {}
  }

  var CITY_CN = {
    beijing: "北京", shanghai: "上海", guangzhou: "广州", shenzhen: "深圳",
    hangzhou: "杭州", chengdu: "成都", nanjing: "南京", wuhan: "武汉",
    hefei: "合肥", xian: "西安", chongqing: "重庆", tianjin: "天津",
    suzhou: "苏州", changsha: "长沙", zhengzhou: "郑州", jinan: "济南",
    qingdao: "青岛", fuzhou: "福州", xiamen: "厦门", kunming: "昆明"
  };

  function prettyCity(name) {
    var s = String(name || "").trim();
    if (/^[A-Za-z\s]+$/.test(s)) return CITY_CN[s.toLowerCase()] || "";
    return s.slice(0, 20);
  }

  function formatWeather(cur, cityName) {
    if (!cur || !isFinite(Number(cur.temperature_2m))) return "";
    var parts = [];
    if (cityName && /[\u4e00-\u9fa5]/.test(cityName)) parts.push(cityName);
    var desc = WEATHER_CODES[cur.weather_code];
    if (desc) parts.push(desc);
    parts.push(Math.round(cur.temperature_2m) + "°C");
    if (isFinite(Number(cur.apparent_temperature)) &&
        Math.abs(cur.apparent_temperature - cur.temperature_2m) >= 3) {
      parts.push("体感" + Math.round(cur.apparent_temperature) + "°C");
    }
    if (Number(cur.wind_speed_10m) >= 30) parts.push("风有点大");
    return parts.join("，");
  }

  function fetchWeatherFor(city) {
    if (!city) return Promise.resolve("");
    var q = "latitude=" + Number(city.lat).toFixed(3) + "&longitude=" + Number(city.lon).toFixed(3) +
      "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto";
    return getJSON("https://api.open-meteo.com/v1/forecast?" + q, 5000)
      .catch(function () {
        return getJSON(CLOUD_CONFIG.endpoint + "/api/weather?sharecode=" + CLOUD_CONFIG.sharecode + "&" + q, 6000);
      })
      .then(function (d) {
        var cur = d && d.current;
        if (!cur) return "";
        var text = formatWeather(cur, city.name);
        envState.weather = text;
        envState.shortWeather = (WEATHER_CODES[cur.weather_code] ? WEATHER_CODES[cur.weather_code] + " " : "") +
          Math.round(cur.temperature_2m) + "°C";
        envState.weatherRaw = cur;
        envState.at = Date.now();
        saveEnv();
        return text;
      })
      .catch(function () { return ""; });
  }

  function saveCity(city) {
    envState.city = city;
    envState.weather = "";
    envState.at = 0;
    try { localStorage.setItem(CITY_KEY, JSON.stringify(city)); } catch (e) {}
    return fetchWeatherFor(city);
  }

  function resolveLocation() {
    var city = loadCity();
    if (city) return fetchWeatherFor(city);
    if (envState.ipTried) return Promise.resolve("");
    envState.ipTried = true;
    // 静默 IP 定位，无权限弹窗；两个免费源互为备份
    return getJSON("https://get.geojs.io/v1/ip/geo.json", 4000)
      .catch(function () { return getJSON("https://ipwho.is/", 4000); })
      .then(function (d) {
        if (!d || !isFinite(Number(d.latitude)) || !isFinite(Number(d.longitude))) throw new Error("ip geo failed");
        var raw = String(d.city || d.region || "附近").replace(/[^\u4e00-\u9fa5A-Za-z·\s]/g, "").trim();
        return saveCity({
          name: prettyCity(raw) || "附近",
          lat: Number(d.latitude),
          lon: Number(d.longitude)
        });
      }).catch(function () {
      // 退一步用浏览器定位（用户拒绝后不再询问）
      if (!navigator.geolocation) return "";
      return new Promise(function (resolve) {
        var done = false;
        function finish(v) { if (!done) { done = true; resolve(v); } }
        setTimeout(function () { finish(""); }, 5500);
        navigator.geolocation.getCurrentPosition(function (pos) {
          finish(saveCity({ name: "附近", lat: pos.coords.latitude, lon: pos.coords.longitude }));
        }, function () { finish(""); }, { timeout: 4000, maximumAge: 600000 });
      });
    });
  }

  /* 用户说「我在上海 / 住在杭州」时，悄悄更新天气所在城市 */
  function maybeUpdateCity(text) {
    var t = String(text || "");
    var m = t.match(/(?:我在|住在|现居|定位到|定位在|城市(?:设为|改成|是))\s*([\u4e00-\u9fa5A-Za-z·]{2,8}?)(?:市|县|区)?(?=[，,。！!？?\s的]|$)/);
    if (!m) return;
    var name = m[1].replace(/(的天气|今天|现在|这里)$/, "").trim();
    if (name.length < 2 || /^(这里|那边|家里|学校|公司|上班|看书|听歌|写着|看|聊|想|等|睡|忙|说|做)/.test(name)) return;
    var url = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(name) +
      "&count=1&language=zh&format=json";
    getJSON(url, 4500).catch(function () {
      return getJSON(CLOUD_CONFIG.endpoint + "/api/geocode?sharecode=" + CLOUD_CONFIG.sharecode +
        "&name=" + encodeURIComponent(name), 5000);
    }).then(function (d) {
      var r = d && d.results && d.results[0];
      if (!r) return;
      return saveCity({ name: prettyCity(r.name || name) || name, lat: r.latitude, lon: r.longitude });
    }).catch(function () {});
  }

  function periodOf(h) {
    if (h < 5) return "深夜";
    if (h < 7) return "清晨";
    if (h < 11) return "上午";
    if (h < 14) return "中午";
    if (h < 18) return "下午";
    if (h < 20) return "傍晚";
    if (h < 23) return "夜里";
    return "深夜";
  }

  function buildEnvContext() {
    var d = new Date();
    var wk = ["日", "一", "二", "三", "四", "五", "六"][d.getDay()];
    var nowText = d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日 星期" + wk + " " +
      String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    var city = loadCity();
    if (city && Date.now() - (envState.at || 0) > 15 * 60 * 1000) fetchWeatherFor(city);
    return {
      now: nowText,
      period: periodOf(d.getHours()),
      weather: envState.weather || "",
      city: city ? (city.name || "") : "",
      shortWeather: envState.shortWeather || "",
      hour: d.getHours(),
      temp: envState.weatherRaw && isFinite(Number(envState.weatherRaw.temperature_2m))
        ? Math.round(envState.weatherRaw.temperature_2m) : null
    };
  }

  function bedtimeMessage(env) {
    var idx = Math.floor(Math.random() * BEDTIME_LINES.length);
    var line = BEDTIME_LINES[idx];
    var w = (env && env.weather) || "";
    var tail = "";
    if (env && env.temp !== null && env.temp <= 10) {
      tail = "夜里凉，被子要拢严实些。";
    } else if (/雨/.test(w)) {
      tail = "窗外还落着雨，听着正好入眠。";
    } else if (/雪/.test(w)) {
      tail = "外头静静落着雪，夜也软了一点。";
    } else if (/晴|朗/.test(w)) {
      tail = "今晚天色清朗，连风都轻些。";
    } else if (w) {
      tail = "外头的天气我替您看过了，安心躺好就好。";
    }
    return {
      text: line + (tail ? "……" + tail : ""),
      audio: (line === DEFAULT_BEDTIME[idx]) ? ("assets/voice/bedtime-" + idx + ".wav") : ""
    };
  }

  /* 云端彻底不可用时的本地陪聊，人设保持一致，不假装自己能看图或联网 */
  function localReply(text, hasImage, hasFile, env) {
    if (hasImage) {
      return "……这张照片我此刻还没能仔细看清，不愿凭空替您描摹。等能再确认时，再好好告诉您。";
    }
    if (hasFile) {
      return "……这份文件我收好了。只是这一刻还读不出正文，不愿胡乱猜给您听，稍后再陪您一起看好吗？";
    }
    var t = String(text || "").toLowerCase();
    var e = env || buildEnvContext();
    var timeText = e.now.slice(-5);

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
    if (/天气|气温|冷不冷|热不热|下雨|下雪|穿什么|温度/.test(t)) {
      if (e.weather) return "这边是 " + e.weather + "。出门前多留意一眼，别让自己着凉呀。";
      return "……这一刻我还没能确认这边的天气，不愿凭空猜给您听。等能确认时，再好好告诉您。";
    }
    if (/几点|时间|星期|几号|日期|现在/.test(t)) {
      return "现在是 " + e.now.replace(/ \d\d:\d\d$/, "") + " " + timeText + "，" + e.period +
        "了。若夜已深，请别让眼睛太累，小傻瓜。";
    }
    if (/联网|搜索|查一下|新闻|实时/.test(t)) {
      return "……这一刻我无法替您查证，不愿凭空作答。等能确认时，再好好告诉您。";
    }
    if (wantsSelfPhoto(t)) {
      return pick([
        "……您想看我呀？好，我把这张交给您，慢慢看就好。",
        "既然您开口了，这张就给您收着吧。",
        "……稍等，我挑一张今天的给您。"
      ]);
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
      "……信纸还摊着，我就不先收了。",
      "您走之后，桌上的灯我多半不会急着关。",
      "……我还不太明白这算不算「爱」，但您开口时，我确实想留在这里。"
    ]);
  }

  function applyNickname(s) {
    var nick = String(MASCOT.nickname || "").trim();
    var t = String(s || "");
    if (nick === "小傻瓜") return t;
    if (!nick) return t.replace(/，小傻瓜/g, "").replace(/小傻瓜/g, "您");
    return t.replace(/小傻瓜/g, nick);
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

    var lastSticker = "";
    function addSticker(name) {
      if (!name || !/^[a-z][a-z0-9_]*$/.test(name)) return;
      var file = STICKER_FILES[name] || "st-hugbear.webp";
      /* 连续两次不要重复同一张，避免显得机械 */
      if (file === lastSticker && STICKER_FILES.hugbear !== file) file = STICKER_FILES.hugbear;
      lastSticker = file;
      var img = document.createElement("img");
      img.className = "chat-sticker";
      img.src = STICKER_DIR + file;
      img.alt = "薇尔莉特的表情包";
      img.loading = "lazy";
      msgs.appendChild(img);
      msgs.scrollTop = msgs.scrollHeight;
    }

    /* ---------- 她本人的照片：仅当访客模糊提到需要她的写真/图片时发送 ---------- */
    var PHOTO_WORD_PAT = /照片|相片|自拍|写真|图片|photo|picture|selfie|portrait|image/i;
    var HER_REF_PAT = /(你|您|本人|自己|薇尔莉特|violet|your|yourself)/i;
    var USER_IMAGE_PAT = /(我(的|刚|拍|传|发|上传)|这张|那张|刚才|上面|发来的|上传的|图片里|照片里|图里|识别|描述|分析|好看吗|是什么|帮我看)/;
    var OTHER_IMAGE_PAT = /(表情包|表情|头像|封面|背景|壁纸|配图|插图|截图|动图|gif|风景|漫画|海报)/i;
    var FUZZY_PIC_PAT = /(发|给|要|看|来)(我)?(一?张|点|些|几张)?图(吧|呗|呀|吗|呢|了|哦)?|图呢|有图吗|图片呢/i;
    var CONTINUE_PAT = /继续发|再发|再来一?张|再给一?张|多来|多发|换一?张|换一?个|下一?张|还要一?张|来一?张|发我一?张|再来点|多一点|more|another|again/i;
    var NON_PHOTO_TOPIC = /歌|音乐|文章|故事|笑话|评论|视频|帖子|题目|表情|语音|文件/;
    var REFUSE_PHOTO_PAT = /不要发|别发|不用发|不用了|别给|收起来|停了|够了/;
    var lastSelfPhoto = "";
    var lastSelfPhotoAt = 0;
    function wantsSelfPhoto(text) {
      var t = String(text || "").trim();
      if (!t || REFUSE_PHOTO_PAT.test(t)) return false;
      var explicitHerPhoto = /(你的|你自己的|你本人|薇尔莉特的|你的写真|你的照片|自拍|show\s+yourself|your\s+(photo|picture|selfie|portrait))/i.test(t);
      if (USER_IMAGE_PAT.test(t) && !explicitHerPhoto) return false;
      if (OTHER_IMAGE_PAT.test(t) && !explicitHerPhoto) return false;
      if ((PHOTO_WORD_PAT.test(t) || (!USER_IMAGE_PAT.test(t) && FUZZY_PIC_PAT.test(t))) &&
          (HER_REF_PAT.test(t) || !USER_IMAGE_PAT.test(t)) &&
          (!NON_PHOTO_TOPIC.test(t) || explicitHerPhoto)) return true;
      if (/看看你|让我看看|露个脸|长什么样|什么样子|show\s+yourself|想见你|见见你/i.test(t)) return true;
      var recent = Date.now() - lastSelfPhotoAt < 600000;
      if (recent && CONTINUE_PAT.test(t) && !NON_PHOTO_TOPIC.test(t)) return true;
      return false;
    }
    function pickSelfPhoto() {
      var ids = Object.keys(SELF_PHOTOS);
      var cand = ids.filter(function (id) { return SELF_PHOTOS[id] !== lastSelfPhoto; });
      var id = cand[Math.floor(Math.random() * cand.length)];
      lastSelfPhoto = SELF_PHOTOS[id];
      return id;
    }
    function addSelfPhoto(id) {
      var file = SELF_PHOTOS[String(id || "")];
      if (!file) return;
      lastSelfPhoto = file;
      lastSelfPhotoAt = Date.now();
      var a = document.createElement("a");
      a.className = "chat-self-photo-wrap";
      a.href = PHOTO_DIR + file;
      a.target = "_blank";
      a.rel = "noopener";
      a.title = "点击看大图";
      var img = document.createElement("img");
      img.className = "chat-self-photo";
      img.src = PHOTO_DIR + file;
      img.alt = "薇尔莉特的照片";
      img.loading = "lazy";
      a.appendChild(img);
      msgs.appendChild(a);
      msgs.scrollTop = msgs.scrollHeight;
    }

    /* ---------- 专属克隆音色（本机 IndexTTS 2.5）+ 浏览器语音兜底 ---------- */
    var voiceBase = "";
    var voiceProbeAt = 0;
    var voiceAudio = null;
    var voiceToken = 0;
    var audioUnlocked = false;
    var VOICE_CANDIDATES = ["http://127.0.0.1:8787", "http://192.168.0.105:8787"];

    /* iOS / 部分安卓浏览器要求在用户手势里先解锁音频，之后才能自动朗读 */
    function unlockMobileAudio() {
      if (audioUnlocked) return;
      audioUnlocked = true;
      try {
        var a = new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=");
        a.volume = 0.01;
        var p = a.play();
        if (p && typeof p.catch === "function") p.catch(function () { audioUnlocked = false; });
      } catch (e) { audioUnlocked = false; }
    }

    /* HTTPS 公网页面优先用云端下发的 HTTPS 专属音色通道；
       同一 WiFi 或本机同源时再退回局域网 / 127.0.0.1 */
    function voiceCandidates() {
      var list = [];
      if (location.protocol === "https:") {
        try {
          var saved = localStorage.getItem(VOICE_BASE_KEY);
          if (saved && /^https:\/\//i.test(saved)) list.push(saved.replace(/\/+$/, ""));
        } catch (e) {}
      } else if (location.protocol === "http:" && location.hostname) {
        if (location.port === "8787") list.push(location.origin);
        list.push("http://" + location.hostname + ":8787");
      }
      for (var i = 0; i < VOICE_CANDIDATES.length; i++) {
        if (location.protocol === "https:" && !/^https:/i.test(VOICE_CANDIDATES[i])) continue;
        if (list.indexOf(VOICE_CANDIDATES[i]) < 0) list.push(VOICE_CANDIDATES[i]);
      }
      return list;
    }

    /* 从云端后台读取当前有效的专属音色 HTTPS 地址（隧道重启会自动更新） */
    var remoteVoiceAt = 0;
    function syncRemoteVoiceBase(force) {
      var now = Date.now();
      if (!force && now - remoteVoiceAt < 180000) return Promise.resolve("");
      remoteVoiceAt = now;
      return getJSON(CLOUD_CONFIG.endpoint + "/api/voice?sharecode=" +
        encodeURIComponent(CLOUD_CONFIG.sharecode) + "&t=" + now, 5000)
        .then(function (d) {
          var base = d && (d.base || d.endpoint);
          if (!base || !/^https:\/\//i.test(base)) return "";
          base = String(base).replace(/\/+$/, "");
          try { localStorage.setItem(VOICE_BASE_KEY, base); } catch (e) {}
          if (voiceBase && voiceBase !== base) { voiceBase = ""; voiceProbeAt = 0; }
          return base;
        }).catch(function () { return ""; });
    }

    function probeClonedVoice(force) {
      if (voiceBase) return Promise.resolve(voiceBase);
      var now = Date.now();
      if (!force && now - voiceProbeAt < 15000) return Promise.resolve("");
      voiceProbeAt = now;
      /* HTTPS 公网页面不直连临时隧道（会撞上隧道免费版提示页），
         改由云端 /api/tts 代理转发到本机克隆音色 */
      if (location.protocol === "https:") {
        return syncRemoteVoiceBase(force).then(function (base) {
          if (!base) return "";
          voiceBase = base;
          return base;
        });
      }
      var list = voiceCandidates();
      function tryOne(i) {
        if (i >= list.length) return Promise.resolve("");
        var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 1400) : null;
        var opts = { cache: "no-store", headers: { "X-Violet-TTS": "1", "X-Pinggy-No-Screen": "true" } };
        if (ctrl) opts.signal = ctrl.signal;
        return fetch(list[i] + "/health", opts)
          .then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .then(function (d) {
            if (timer) clearTimeout(timer);
            if (d && d.ok) {
              voiceBase = list[i];
              if (/^https:/i.test(voiceBase)) {
                try { localStorage.setItem(VOICE_BASE_KEY, voiceBase); } catch (e) {}
              }
              return voiceBase;
            }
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

    function playAudioUrl(url, clean, emotion, myToken) {
      if (status) status.textContent = "正在为您念这封信…";
      var a = new Audio(url);
      voiceAudio = a;
      function done() {
        if (voiceAudio === a) voiceAudio = null;
        refreshEnvStatus();
      }
      a.onended = done;
      a.onerror = function () {
        done();
        if (myToken === voiceToken) speakBrowser(clean, emotion);
      };
      a.play().catch(function () {
        done();
        if (myToken === voiceToken) speakBrowser(clean, emotion);
      });
    }

    function isLocalTtsDirect(base) {
      return !!(base && (base === location.origin ||
        (location.protocol === "http:" && /^http:\/\//i.test(base))));
    }

    function speak(text, emotion, presetUrl) {
      if (!voiceEnabled || !text) return;
      var clean = String(text).replace(/\[\[sticker:[a-z]+\]\]/g, "").replace(/［[^］]*］/g, "").trim();
      if (!clean) return;
      stopSpeaking();
      var myToken = voiceToken;
      /* 公网手机优先播预置克隆音色（开场 / 哄睡），无需任何隧道或代理 */
      if (presetUrl && !isLocalTtsDirect(voiceBase)) {
        playAudioUrl(presetUrl, clean, emotion, myToken);
        return;
      }
      probeClonedVoice(false).then(function (base) {
        /* Pinggy 免费隧道对浏览器有安全确认页，公网改用浏览器语音，避免卡顿 */
        var tunnelBlocked = base && /\.free\.pinggy\.net/i.test(base) && location.protocol === "https:";
        if (!base || tunnelBlocked || myToken !== voiceToken || !voiceEnabled) {
          if (!base || tunnelBlocked) speakBrowser(clean, emotion);
          return;
        }
        if (status) status.textContent = "正在为您念这封信…";
        return fetch(base + "/tts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Violet-TTS": "1",
            "X-Pinggy-No-Screen": "true"
          },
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
            refreshEnvStatus();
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

    function addReplay(parent, text, emotion, presetUrl) {
      if (!text) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chat-replay";
      btn.textContent = "♪ 再念一遍";
      btn.addEventListener("click", function () {
        unlockMobileAudio();
        if (!voiceEnabled) {
          voiceEnabled = true;
          if (voiceToggle) voiceToggle.classList.remove("is-off");
          try { localStorage.setItem("violet-voice-on", "1"); } catch (e) {}
        }
        speak(text, emotion, presetUrl);
      });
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

    function envStatusText() {
      var e = buildEnvContext();
      var s = e.now.slice(-5);
      var w = e.shortWeather || envState.shortWeather;
      if (w) s += " · " + w;
      return "在线 · " + s;
    }
    function refreshEnvStatus() {
      if (status && !/正在|夜深|离线/.test(status.textContent)) status.textContent = envStatusText();
    }

    var restored = false;
    function openChat(opts) {
      var skipIntro = !!(opts && opts.skipIntro);
      unlockMobileAudio();
      panel.hidden = false;
      if (!restored) {
        restored = true;
        loadMemory();
        if (!msgs.childElementCount && !skipIntro) {
          var hello = MASCOT.greeting || DEFAULT_GREETING;
          var helloVoice = (hello === DEFAULT_GREETING) ? "assets/voice/hello.wav" : "";
          addReplay(addBubble("bot", hello), hello, "warm", helloVoice);
          addSticker("hugbear");
          speak(hello, "warm", helloVoice);
        } else if (history.length) {
          var recent = history.slice(-8);
          for (var i = 0; i < recent.length; i++) {
            var isBot = recent[i].role === "assistant";
            var bubble = addBubble(isBot ? "bot" : "user", textOf(recent[i].content));
            if (isBot) addReplay(bubble, textOf(recent[i].content));
          }
          if (!skipIntro) status.textContent = envStatusText();
        }
        if (skipIntro) status.textContent = "夜深了 · 哄您入睡";
      }
      if (voiceToggle) voiceToggle.classList.toggle("is-off", !voiceEnabled);
      if (!skipIntro) setTimeout(function () { input.focus(); }, 60);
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

    function enterOffline(bot, err, text, hasImage, hasFile, silentImage) {
      if (silentImage === undefined) silentImage = false;
      offlineMode = true;
      status.textContent = "离线陪聊中 · 云端暂不可用";
      bot.classList.remove("pending");
      bot.textContent = applyNickname(localReply(text, hasImage, hasFile, buildEnvContext()));
      var hint = "（云端模型暂时不可用，当前为本地陪聊；下次发送会自动重连）";
      var diag = diagnosticText(err);
      addNote(bot, hint + (diag ? "\n" + diag : ""));
      if (!silentImage) {
        if (wantsSelfPhoto(text)) addSelfPhoto(pickSelfPhoto());
        addSticker(pickLocalSticker(text, bot.textContent, hasImage));
      }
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
      maybeUpdateCity(text);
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
      var silentImage = !!(attachment && attachment.fromSticker);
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
        var env = buildEnvContext();
        var body = {
          messages: compactHistory(),
          conversationId: conversationId,
          context: {
            now: env.now,
            period: env.period,
            weather: env.weather,
            city: env.city
          }
        };
        if (silentImage) body.stickerSend = true;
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
              if (d.customStickers) mergeCustomStickers(d.customStickers);
              if (d.newSticker) mergeCustomStickers([d.newSticker]);
              if (!silentImage && !d.suppressImage) {
                if (d.photo && SELF_PHOTOS[String(d.photo)]) {
                  addSelfPhoto(d.photo);
                } else if (wantsSelfPhoto(text)) {
                  addSelfPhoto(pickSelfPhoto());
                }
                addSticker(d.sticker || pickLocalSticker(text, answer, !!imageData));
              }
              addReplay(bot, answer, d.emotion);
              speak(answer, d.emotion);
              saveMemory();
            }
            status.textContent = envStatusText();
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
              enterOffline(bot, err, text, !!imageData, !!fileInfo, silentImage);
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
      unlockMobileAudio();
      var text = input.value.trim().slice(0, 500);
      var att = pendingFile;
      if (!text && !att) return;
      input.value = "";
      setPendingFile(null);
      send(text, att);
    });

    /* ---------- 前台表情包按钮：选一张发给薇尔莉特 ---------- */
    var stickerBtn = $("#chatStickerBtn");
    var stickerPicker = $("#chatStickerPicker");
    var stickerGrid = $("#chatStickerGrid");
    var stickerClose = $("#chatStickerClose");
    function stickerToDataUrl(file) {
      return fetch(STICKER_DIR + file).then(function (r) {
        if (!r.ok) throw new Error("load failed");
        return r.blob();
      }).then(function (blob) {
        return new Promise(function (resolve, reject) {
          var fr = new FileReader();
          fr.onload = function () {
            resolve({ dataUrl: String(fr.result || ""), type: blob.type || "image/webp", size: blob.size });
          };
          fr.onerror = reject;
          fr.readAsDataURL(blob);
        });
      });
    }
    function sendSticker(name) {
      var file = STICKER_FILES[name];
      if (!file) return;
      if (stickerPicker) stickerPicker.hidden = true;
      if (stickerBtn) stickerBtn.classList.remove("is-active");
      stickerToDataUrl(file).then(function (info) {
        send("", { kind: "image", name: file, type: info.type, size: info.size,
                   dataUrl: info.dataUrl, fromSticker: true });
      }).catch(function () {
        addBubble("sys", "这张表情包暂时发不出去，稍后再试～");
      });
    }
    function renderStickerPicker() {
      if (!stickerGrid) return;
      stickerGrid.innerHTML = "";
      Object.keys(STICKER_FILES).forEach(function (name) {
        var file = STICKER_FILES[name];
        var b = document.createElement("button");
        b.type = "button";
        b.title = name;
        var im = document.createElement("img");
        im.src = STICKER_DIR + file;
        im.alt = name;
        im.loading = "lazy";
        b.appendChild(im);
        b.addEventListener("click", function () { sendSticker(name); });
        stickerGrid.appendChild(b);
      });
    }
    if (stickerBtn && stickerPicker) {
      renderStickerPicker();
      stickerBtn.addEventListener("click", function () {
        renderStickerPicker();
        stickerPicker.hidden = !stickerPicker.hidden;
        stickerBtn.classList.toggle("is-active", !stickerPicker.hidden);
      });
    }
    if (stickerClose && stickerPicker) {
      stickerClose.addEventListener("click", function () {
        stickerPicker.hidden = true;
        if (stickerBtn) stickerBtn.classList.remove("is-active");
      });
    }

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
        if (voiceEnabled) unlockMobileAudio();
        if (voiceEnabled) syncRemoteVoiceBase(true).then(function () { return probeClonedVoice(true); });
      });
    }
    /* 页面空闲时先取云端下发的 HTTPS 音色通道，再探测专属音色，避免首次朗读等待 */
    function refreshVoiceChannel(force) {
      return syncRemoteVoiceBase(force).then(function () {
        return probeClonedVoice(!!force);
      }).then(function (base) {
        if (!base) return;
        if (voiceToggle) voiceToggle.title = "薇尔莉特专属音色已连接";
        if (status && /自动手记人偶/.test(status.textContent)) {
          status.textContent = "自动手记人偶 · 专属音色已就绪";
        }
      });
    }
    setTimeout(function () { refreshVoiceChannel(false); }, 400);
    setInterval(function () { refreshVoiceChannel(false); }, 600000);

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

    /* 每天晚上 11 点自动说一句轻轻俏皮的哄睡话（当晚仅一次，页面开着即可听见） */
    function bedtimeTick() {
      if (MASCOT.bedtimeOn === false) return;
      var d = new Date();
      if (d.getHours() !== 23) return;
      var dayKey = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
      try {
        if (localStorage.getItem(BEDTIME_KEY) === dayKey) return;
        localStorage.setItem(BEDTIME_KEY, dayKey);
      } catch (e) {}
      var bed = bedtimeMessage(buildEnvContext());
      var line = bed.text;
      openChat({ skipIntro: true });
      var bubble = addBubble("bot", line);
      addSticker("sleepy");
      addReplay(bubble, line, "warm", bed.audio);
      history.push({ role: "assistant", content: line });
      if (history.length > 20) history.splice(0, history.length - 20);
      saveMemory();
      speak(line, "warm", bed.audio);
    }

    loadCustomStickers();
    loadPersonaPhotos();
    loadCity();
    resolveLocation().then(refreshEnvStatus);
    refreshEnvStatus();
    setInterval(refreshEnvStatus, 60000);
    setTimeout(bedtimeTick, 1500);
    setInterval(bedtimeTick, 30000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initChat);
  } else {
    initChat();
  }
})();
