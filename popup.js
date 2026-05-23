const out = document.getElementById("output");
const llmOut = document.getElementById("llm-output");
let parsed;

// === Загрузка сохранённых настроек ===
document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.local.get(["llmSettings"], (result) => {
    if (result.llmSettings) {
      document.getElementById("baseUrl").value =
        result.llmSettings.baseUrl || "https://api.openai.com/v1";
      document.getElementById("apiKey").value = result.llmSettings.apiKey || "";
      document.getElementById("model").value =
        result.llmSettings.model || "gpt-4o";
      document.getElementById("prompt").value =
        result.llmSettings.prompt || "{subtitles}";
    }
  });
});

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

    //let parsed;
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

// Сохраняем настройки
document.getElementById("save-llm").addEventListener("click", async () => {
  const baseUrl = document.getElementById("baseUrl").value.trim();
  const apiKey = document.getElementById("apiKey").value.trim();
  const model = document.getElementById("model").value.trim();
  const promptTemplate = document.getElementById("prompt").value.trim();

  chrome.storage.local.set({
    llmSettings: { baseUrl, apiKey, model, prompt: promptTemplate },
  });
});

// === Отправка в LLM ===
document.getElementById("send-llm").addEventListener("click", async () => {
  llmOut.textContent = "Отправка запроса...";

  // Сохраняем настройки
  const baseUrl = document.getElementById("baseUrl").value.trim();
  const apiKey = document.getElementById("apiKey").value.trim();
  const model = document.getElementById("model").value.trim();
  const promptTemplate = document.getElementById("prompt").value.trim();

  chrome.storage.local.set({
    llmSettings: { baseUrl, apiKey, model, prompt: promptTemplate },
  });

  if (!baseUrl || !apiKey) {
    llmOut.textContent = "❌ Введите Base URL и API Key.";
    return;
  }

  // Получаем текст субтитров
  chrome.storage.local.get(["subtitlesText"], async (result) => {
    // const subtitles = result.subtitlesText;
    // if (!subtitles) {
    //   llmOut.textContent = "❌ Сначала получите субтитры (кнопка выше).";
    //   return;
    // }

    // Формируем сообщение, заменяя плейсхолдер
    //const userMessage = promptTemplate.replace("{subtitles}", subtitles);

    const userMessage = document.getElementById("prompt").value.trim();
    // Формируем endpoint (chat completions совместимый)
    const url = baseUrl.replace(/\/$/, "") + "/chat/completions";

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model,
          messages: [
            {
              role: "system",
              content: userMessage,
            },
            { role: "user", content: parsed },
          ],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(`HTTP ${response.status}: ${err}`);
      }

      const data = await response.json();
      const reply =
        data.choices?.[0]?.message?.content || JSON.stringify(data, null, 2);
      llmOut.textContent = reply;
    } catch (error) {
      llmOut.textContent = "❌ Ошибка: " + error.message;
    }
  });
});
