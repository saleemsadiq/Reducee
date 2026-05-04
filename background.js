async function callGeminiAPI(text, apiKey, isShort) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const lengthInstruction = isShort
    ? "Provide EXACTLY 3 bullet points for the summary."
    : "Provide a comprehensive summary.";

  const prompt = `
    Analyze the following webpage content. ${lengthInstruction}
    Provide a structured summary in strictly formatted JSON.
    Do not use markdown blocks, just return valid JSON.
    Format: {"readingTime": "X min read", "summary": ["bullet 1", "bullet 2"], "insights": ["insight 1", "insight 2"]}
    Content: ${text}
  `;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });

  if (!response.ok) throw new Error("API request failed. Check API key.");
  const data = await response.json();

  const rawText = data.candidates[0].content.parts[0].text;
  const cleanJsonText = rawText
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  return JSON.parse(cleanJsonText);
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "PROCESS_SUMMARY") {
    chrome.storage.local.get(["aiApiKey"], async (result) => {
      if (!result.aiApiKey) {
        sendResponse({
          error: "API Key missing. Please set it in the extension options.",
        });
        return;
      }

      try {
        const aiResult = await callGeminiAPI(
          request.content,
          result.aiApiKey,
          request.isShort
        );
        sendResponse({ success: true, data: aiResult });
      } catch (error) {
        sendResponse({ error: error.message || "Failed to generate summary." });
      }
    });
    return true;
  }
});
