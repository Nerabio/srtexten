// Слушаем сообщения из MAIN мира и сохраняем в chrome.storage
window.addEventListener("message", (event) => {
  if (event.source !== window) return;
  if (
    event.data?.source === "yt-subcatcher" &&
    event.data?.type === "TIMEDTEXT_RESPONSE"
  ) {
    console.log("[ISOLATED] Получены данные субтитров от MAIN");

    // Формируем ключ: текущий URL страницы (или можно videoId)
    const pageUrl = window.location.href;

    chrome.storage.local.set(
      {
        [`subtitles_${pageUrl}`]: {
          ...event.data.data,
          timestamp: Date.now(),
        },
      },
      () => {
        console.log(
          "[ISOLATED] Данные сохранены с ключом:",
          `subtitles_${pageUrl}`,
        );
      },
    );
  }
});
console.log("[ISOLATED] Слушатель postMessage активирован");
