const out = document.getElementById("output");

const getFormatedText = (obj) => {
  return obj.events
    .flatMap((event) =>
      event.segs ? event.segs.map((seg) => seg.utf8 || "") : [],
    )
    .join(" ")
    .replaceAll("\n", "");
};

document.getElementById("get-subs").addEventListener("click", async () => {
  out.textContent = "Читаем сохранённые субтитры...";

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab.url.includes("youtube.com/watch")) {
    out.textContent = "❌ Откройте видео на YouTube.";
    return;
  }

  chrome.storage.local.get(["ytSubtitles"], (result) => {
    const data = result.ytSubtitles;
    if (!data || !data.body) {
      out.textContent =
        "❌ Субтитры ещё не загружены. Перезагрузите страницу или дождитесь начала воспроизведения.";
      return;
    }

    let parsed;
    try {
      //parsed = JSON.parse(data.body); // YouTube обычно возвращает JSON
      parsed = getFormatedText(JSON.parse(data.body));
    } catch {
      parsed = data.body; // на случай XML
    }

    out.textContent =
      `✅ Субтитры получены!\nURL: ${data.url}\n\n` +
      JSON.stringify(parsed, null, 2);
  });
});
