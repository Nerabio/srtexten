// Перехват fetch и XHR, отправка данных через window.postMessage
function interceptTimedtext() {
  const origFetch = window.fetch;
  window.fetch = async (...args) => {
    const url = args[0] instanceof Request ? args[0].url : String(args[0]);
    console.log("[MAIN] fetch:", url.substring(0, 80));
    const res = await origFetch(...args);
    if (url.includes("/api/timedtext")) {
      console.log("🚀 [MAIN] ПЕРЕХВАЧЕН timedtext fetch!");
      const clone = res.clone();
      clone.text().then((body) => {
        window.postMessage(
          {
            source: "yt-subcatcher",
            type: "TIMEDTEXT_RESPONSE",
            data: { url, body },
          },
          "*",
        );
      });
    }
    return res;
  };

  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    this._url = url;
    console.log("[MAIN] XHR open:", method, url.substring(0, 80));
    return origOpen.apply(this, arguments);
  };
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function () {
    this.addEventListener("load", () => {
      // console.log("[MAIN] XHR load:", this._url?.substring(0, 80));
      if (this._url && this._url.includes("/api/timedtext")) {
        console.log("🚀 [MAIN] ПЕРЕХВАЧЕН timedtext XHR!");
        window.postMessage(
          {
            source: "yt-subcatcher",
            type: "TIMEDTEXT_RESPONSE",
            data: { url: this._url, body: this.responseText },
          },
          "*",
        );
      }
    });
    return origSend.apply(this, arguments);
  };
}

interceptTimedtext();
console.log("[MAIN] Перехватчик установлен. Ожидание запросов...");
