// Слушаем сообщения из MAIN мира и сохраняем в chrome.storage
window.addEventListener("message", (event) => {
  if (event.source !== window) return;
  if (
    event.data?.source === "yt-subcatcher" &&
    event.data?.type === "TIMEDTEXT_RESPONSE"
  ) {
    console.log("[ISOLATED] Получены данные субтитров от MAIN");
    chrome.storage.local.set(
      {
        ytSubtitles: {
          ...event.data.data,
          timestamp: Date.now(),
        },
      },
      () => {
        console.log("[ISOLATED] Данные сохранены в storage");
      },
    );
  }
});
console.log("[ISOLATED] Слушатель postMessage активирован");
