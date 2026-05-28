const out = document.getElementById("output");
const llmOut = document.getElementById("llm-output");
let parsed;

// === Загрузка сохранённых настроек ===
document.addEventListener("DOMContentLoaded", async () => {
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

  const result = await getValue("subtitles");
  if (result) {
    out.textContent = result;
  }

  const llmResponse = await getValue("llm");
  if (llmResponse) {
    llmOut.textContent = llmResponse;
  }
});

chrome.tabs.onActivated.addListener(async () => {
  out.textContent = (await getValue("subtitles")) ?? "";
  llmOut.textContent = (await getValue("llm")) ?? "";
});

const getFormatedText = (obj) => {
  return obj.events
    .flatMap((event) =>
      event.segs ? event.segs.map((seg) => seg.utf8 || "") : [],
    )
    .join(" ")
    .replaceAll("\n", "");
};

const getValue = async (prefix = "") => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const key = `${prefix}_${tab.url}`;
  const result = await chrome.storage.local.get([key]);
  const data = result[key];
  return data?.body;
};

const setValue = async (value, prefix = "") => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const key = `${prefix}_${tab.url}`;
  await chrome.storage.local.set(
    {
      [key]: {
        body: value,
        timestamp: Date.now(),
      },
    },
    () => {
      console.log("Данные сохранены с ключом:", `${key}`);
    },
  );
};

document.getElementById("get-subs").addEventListener("click", async () => {
  out.textContent = "Читаем сохранённые субтитры...";
  const result = await getValue("subtitles");

  if (!result) {
    out.textContent =
      "❌ Субтитры ещё не загружены. Перезагрузите страницу или дождитесь начала воспроизведения.";
    return;
  } else {
    out.textContent = result;
  }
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

  const subtitles = await getValue("subtitles");
  if (!subtitles) {
    out.textContent = "❌ Нет сохраненных субтитров.";
    return;
  }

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
          { role: "user", content: subtitles },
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
    setValue(reply, "llm");
  } catch (error) {
    llmOut.textContent = "❌ Ошибка: " + error.message;
  }
});
