let currentUrl = "";
let currentSummaryData = null;

function setUIState(state, message = "") {
  document.getElementById("loading").classList.add("hidden");
  document.getElementById("errorBox").classList.add("hidden");
  document.getElementById("resultBox").classList.add("hidden");
  document.getElementById("summarizeBtn").disabled = false;

  if (state === "loading") {
    document.getElementById("loading").classList.remove("hidden");
    document.getElementById("summarizeBtn").disabled = true;
  } else if (state === "error") {
    document.getElementById("errorBox").classList.remove("hidden");
    document.getElementById("errorBox").textContent = message;
  } else if (state === "success") {
    document.getElementById("resultBox").classList.remove("hidden");
    document.getElementById("copyBtn").disabled = false;
  }
}

function renderSummary(data) {
  currentSummaryData = data;
  document.getElementById("readTime").textContent = data.readingTime || "";

  const summaryList = document.getElementById("summaryList");
  summaryList.innerHTML = "";
  data.summary.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    summaryList.appendChild(li);
  });

  const insightsList = document.getElementById("insightsList");
  insightsList.innerHTML = "";
  data.insights.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    insightsList.appendChild(li);
  });
}

function copyToClipboard() {
  if (!currentSummaryData) return;
  const textToCopy = `Summary:\n- ${currentSummaryData.summary.join(
    "\n- "
  )}\n\nKey Insights:\n- ${currentSummaryData.insights.join("\n- ")}`;
  navigator.clipboard.writeText(textToCopy).then(() => {
    const copyBtn = document.getElementById("copyBtn");
    copyBtn.textContent = "Copied!";
    setTimeout(() => {
      copyBtn.textContent = "Copy";
    }, 2000);
  });
}

async function handleSummarize() {
  setUIState("loading");

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentUrl = tab.url;

  // checkbox state to the cache key so short and long summaries cache separately
  const isShort = document.getElementById("shortSummaryCheck").checked;
  const cacheKey = `summary_${currentUrl}_${isShort}`;

  chrome.storage.local.get([cacheKey], (result) => {
    if (result[cacheKey]) {
      renderSummary(result[cacheKey]);
      setUIState("success");
      return;
    }

    executeExtraction(tab.id, cacheKey, isShort);
  });
}

function executeExtraction(tabId, cacheKey, isShort) {
  chrome.scripting.executeScript(
    {
      target: { tabId: tabId },
      files: ["content.js"],
    },
    () => {
      chrome.tabs.sendMessage(
        tabId,
        { action: "EXTRACT_CONTENT" },
        (response) => {
          if (chrome.runtime.lastError || !response) {
            setUIState(
              "error",
              "Could not read page content. Try reloading the page."
            );
            return;
          }

          document.getElementById("pageTitle").textContent = response.title;
          const words = response.content.split(/\s+/).length;
          document.getElementById("wordCount").textContent = words;

          chrome.runtime.sendMessage(
            {
              action: "PROCESS_SUMMARY",
              content: response.content,
              isShort: isShort,
            },
            (bgResponse) => {
              if (bgResponse.error) {
                setUIState("error", bgResponse.error);
              } else {
                const summaryData = bgResponse.data;
                let cacheObj = {};
                cacheObj[cacheKey] = summaryData;
                chrome.storage.local.set(cacheObj);
                renderSummary(summaryData);
                setUIState("success");
              }
            }
          );
        }
      );
    }
  );
}

document.addEventListener("DOMContentLoaded", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  document.getElementById("pageTitle").textContent =
    tab.title || "Current Page";
});

document
  .getElementById("summarizeBtn")
  .addEventListener("click", handleSummarize);
document.getElementById("copyBtn").addEventListener("click", copyToClipboard);

document.getElementById("optionsBtn").addEventListener("click", () => {
  if (chrome.runtime.openOptionsPage) {
    chrome.runtime.openOptionsPage();
  } else {
    window.open(chrome.runtime.getURL("options/options.html"));
  }
});

document.getElementById("resetBtn").addEventListener("click", () => {
  document.getElementById("resultBox").classList.add("hidden");
  document.getElementById("errorBox").classList.add("hidden");
  document.getElementById("summarizeBtn").disabled = false;
  currentSummaryData = null;
  chrome.storage.local.remove(`summary_${currentUrl}_true`);
  chrome.storage.local.remove(`summary_${currentUrl}_false`);
});
