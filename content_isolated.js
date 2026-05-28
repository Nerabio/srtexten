// Слушаем сообщения из MAIN мира и сохраняем в chrome.storage
const getFormatedText = (obj) => {
  return obj.events
    .flatMap((event) =>
      event.segs ? event.segs.map((seg) => seg.utf8 || "") : [],
    )
    .join(" ")
    .replaceAll("\n", "");
};

window.addEventListener("message", (event) => {
  if (event.source !== window) return;
  if (
    event.data?.source === "yt-subcatcher" &&
    event.data?.type === "TIMEDTEXT_RESPONSE"
  ) {
    console.log("[ISOLATED] Получены данные субтитров от MAIN");

    // Формируем ключ: текущий URL страницы (или можно videoId)
    const pageUrl = window.location.href;

    const resultText = getFormatedText(JSON.parse(event.data.data.body));
    chrome.storage.local.set(
      {
        [`subtitles_${pageUrl}`]: {
          body: resultText,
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
