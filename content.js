function extractMainContent() {
  const article = document.querySelector("article");
  if (article) {
    return article.innerText;
  }

  const paragraphs = document.querySelectorAll("p, h1, h2, h3");
  let content = "";
  paragraphs.forEach((p) => {
    const text = p.innerText.trim();
    if (text.length > 20) {
      content += text + "\n\n";
    }
  });

  return content.slice(0, 15000);
}

chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
  if (request.action === "EXTRACT_CONTENT") {
    const text = extractMainContent();
    sendResponse({ content: text, title: document.title });
  }
  return true;
});
