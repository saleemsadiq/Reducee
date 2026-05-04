function saveOptions() {
  const apiKey = document.getElementById("apiKey").value;
  chrome.storage.local.set({ aiApiKey: apiKey }, function () {
    const status = document.getElementById("status");
    status.style.display = "block";
    setTimeout(function () {
      status.style.display = "none";
    }, 2000);
  });
}

function restoreOptions() {
  chrome.storage.local.get(["aiApiKey"], function (result) {
    if (result.aiApiKey) {
      document.getElementById("apiKey").value = result.aiApiKey;
    }
  });
}

document.addEventListener("DOMContentLoaded", restoreOptions);
document.getElementById("saveBtn").addEventListener("click", saveOptions);
