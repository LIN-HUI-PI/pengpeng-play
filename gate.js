/* 碰碰的樂園：解鎖狀態、家長驗證、購買橋接
   - 免費：英文樂園第 1、2 關（心情、認識顏色）
   - 付費（一次買斷「完整版」）：英文樂園第 3 關起、碰碰打碟系列，以及之後新增的內容
   - 購買一律走商店內購。App 打包時，由原生外掛提供 window.PPStore：
       PPStore.buy()     → Promise<boolean>  購買「完整版」
       PPStore.restore() → Promise<boolean>  恢復購買
     並在載入本檔之前設定 window.PP_BUILD = "store"。
   - 沒有 PPStore 時（網頁開發版）會出現「模擬購買」按鈕，方便測試；商店版不會出現。 */
(function () {
  var KEY = "pp_unlocked";
  var BUILD = window.PP_BUILD || "dev";
  var PP = window.PP = {};

  PP.unlocked = function () { if (BUILD === "web") return false; try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } };
  function setUnlocked(v) { try { if (v) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch (e) {} }

  var css = document.createElement("style");
  css.textContent =
    "#ppm{position:fixed;inset:0;background:rgba(74,52,38,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}" +
    "#ppm .box{background:#fffaf0;border-radius:24px;max-width:340px;width:100%;padding:20px 18px;text-align:center;color:#4a3426;box-shadow:0 8px 30px rgba(0,0,0,.35)}" +
    "#ppm h2{color:#c4527a;font-size:1.3rem;margin-bottom:6px}" +
    "#ppm p{line-height:1.6;margin:6px 0;font-size:1rem}" +
    "#ppm small{color:#8a6f5a;display:block;line-height:1.5;margin-top:6px}" +
    "#ppm button,#ppm a.b{display:block;width:100%;margin-top:10px;border:0;border-radius:22px;padding:13px;font-size:1.05rem;font-weight:800;color:#fff;background:#d9739a;text-decoration:none;cursor:pointer}" +
    "#ppm button.g,#ppm a.g{background:#ecd9cf;color:#8a6f5a}" +
    "#ppm button.s{background:#5b9be0}" +
    "#ppm .opts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}" +
    "#ppm .opts button{margin:0;font-size:1.3rem;background:#fff;color:#c4527a;border:3px solid #d9739a}" +
    "#ppm .msg{color:#e0463c;font-weight:700;min-height:1.3rem}";
  document.head.appendChild(css);

  function close() { var m = document.getElementById("ppm"); if (m) m.remove(); }
  function show(html) { close(); var m = document.createElement("div"); m.id = "ppm"; m.innerHTML = '<div class="box">' + html + "</div>"; document.body.appendChild(m); return m; }
  function el(sel) { return document.querySelector("#ppm " + sel); }

  /* ---- 家長驗證（購買前必經）---- */
  function parentGate(onPass, onCancel, tries) {
    tries = tries || 0;
    var a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), ans = a * b;
    var set = [ans]; while (set.length < 4) { var w = ans + (Math.floor(Math.random() * 11) - 5) * (Math.random() < .5 ? 1 : 2); if (w > 0 && set.indexOf(w) < 0) set.push(w); }
    set.sort(function () { return Math.random() - .5; });
    show('<h2>👨‍👩‍👧 請大人協助</h2><p>為了保護小朋友，請家長回答：</p><p style="font-size:1.6rem;font-weight:800">' + a + " × " + b + " = ？</p>" +
      '<div class="opts">' + set.map(function (n) { return '<button data-n="' + n + '">' + n + "</button>"; }).join("") + '</div><div class="msg"></div><button class="g" id="ppx">取消</button>');
    document.querySelectorAll("#ppm .opts button").forEach(function (btn) {
      btn.onclick = function () {
        if (+btn.dataset.n === ans) { onPass(); }
        else if (tries >= 2) { close(); if (onCancel) onCancel(); }
        else { el(".msg").innerText = "再想一想～"; setTimeout(function () { parentGate(onPass, onCancel, tries + 1); }, 600); }
      };
    });
    el("#ppx").onclick = function () { close(); if (onCancel) onCancel(); };
  }

  /* ---- 購買 / 恢復 ---- */
  function doBuy(done) {
    var store = window.PPStore;
    if (store && store.buy) {
      show("<h2>處理中…</h2><p>正在連線商店</p>");
      store.buy().then(function (ok) { if (ok) { setUnlocked(true); } close(); if (done) done(ok); }).catch(function () { close(); if (done) done(false); });
    } else if (BUILD === "dev") { setUnlocked(true); close(); if (done) done(true); }
    else { show("<h2>暫時無法購買</h2><p>目前無法連線商店，請稍後再試。</p><button class='g' onclick='PP.close()'>好</button>"); }
  }
  function doRestore(done) {
    var store = window.PPStore;
    if (store && store.restore) {
      show("<h2>處理中…</h2><p>正在恢復購買</p>");
      store.restore().then(function (ok) {
        if (ok) setUnlocked(true);
        show("<h2>" + (ok ? "已恢復購買 🎉" : "沒有找到購買紀錄") + "</h2><p>" + (ok ? "完整版已解鎖。" : "請確認使用的是購買時的商店帳號。") + "</p><button onclick='PP.close();location.reload()'>好</button>");
      }).catch(function () { show("<h2>暫時無法恢復</h2><p>請稍後再試。</p><button class='g' onclick='PP.close()'>好</button>"); });
    } else { show("<h2>只能在 App 內恢復購買</h2><p>請在商店下載的碰碰 App 中使用。</p><button class='g' onclick='PP.close()'>好</button>"); }
  }

  PP.close = close;

  /* ---- 對外：要求完整版（點到上鎖內容時呼叫）---- */
  PP.ask = function (opts) {
    opts = opts || {};
    if (BUILD === "web") { show("<h2>🔒 完整版內容</h2><p>這裡是完整版才有的內容。<br>請到 App Store 或 Google Play，<br>下載「碰碰的樂園」App 一起玩！</p><p>前兩關可以在這裡免費試玩喔！</p><button class='g' onclick='PP.close()'>好</button>"); return; }
    var back = opts.back;
    var dev = !window.PPStore && BUILD === "dev";
    var m = show("<h2>🔒 完整版內容</h2><p>這裡是完整版才有的內容。<br>前兩關可以免費玩喔！</p>" +
      "<button id='ppbuy'>🔓 解鎖完整版（家長操作）</button>" +
      "<button class='s' id='pprestore'>↻ 恢復購買</button>" +
      "<button class='g' id='ppclose'>" + (back ? "回首頁" : "先不要") + "</button>" +
      "<small>一次購買，解鎖目前所有內容。購買由家長在商店完成。" + (dev ? "<br>（開發測試版：按下會模擬購買）" : "") + "</small>");
    el("#ppbuy").onclick = function () { parentGate(function () { doBuy(function (ok) { if (ok) location.reload(); }); }, function () { PP.ask(opts); }); };
    el("#pprestore").onclick = function () { parentGate(function () { doRestore(); }, function () { PP.ask(opts); }); };
    el("#ppclose").onclick = function () { close(); if (back) location.href = back; };
  };

  /* 付費頁面開頭呼叫：未解鎖就擋住 */
  PP.guard = function () { if (!PP.unlocked()) PP.ask({ back: "index.html" }); };

  /* ---- 家長區 ---- */
  PP.parentArea = function () {
    if (BUILD === "web") { show("<h2>👨‍👩‍👧 家長區</h2><p>這裡是免費試玩版。<br>完整版請在 App Store 或 Google Play 下載「碰碰的樂園」。</p><a class='b s' href='privacy.html'>隱私政策</a><button class='g' onclick='PP.close()'>關閉</button>"); return; }
    parentGate(function () {
      var u = PP.unlocked();
      show("<h2>👨‍👩‍👧 家長區</h2><p>完整版：<b>" + (u ? "已解鎖 ✅" : "尚未解鎖") + "</b></p>" +
        (u ? "" : "<button id='ppbuy'>🔓 解鎖完整版</button>") +
        "<button class='s' id='pprestore'>↻ 恢復購買</button>" +
        "<a class='b s' href='privacy.html'>隱私政策</a>" +
        (BUILD === "dev" && u ? "<button class='g' id='ppreset'>（測試）重新上鎖</button>" : "") +
        "<button class='g' id='ppclose'>關閉</button><small>碰碰的樂園・不含廣告，不蒐集個人資料</small>");
      if (!u) el("#ppbuy").onclick = function () { doBuy(function (ok) { if (ok) location.reload(); }); };
      el("#pprestore").onclick = function () { doRestore(); };
      var r = el("#ppreset"); if (r) r.onclick = function () { setUnlocked(false); location.reload(); };
      el("#ppclose").onclick = close;
    });
  };
})();
