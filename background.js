async function getSummaryFromProxy(text, isShort) {
  // Point directly to your autonomous proxy
  const PROXY_URL =
    "https://summerizer-extension-proxy-x1q3.vercel.app/api/summarize";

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

  const response = await fetch(PROXY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: prompt,
    }),
  });

  if (!response.ok) throw new Error("Proxy server request failed.");
  const data = await response.json();

  // Catch Groq API errors before trying to read the 'choices' array
  if (data.error) {
    throw new Error(`API Error: ${data.error.message || "Unknown error"}`);
  }

  // Groq's API returns the AI's message inside choices[0].message.content
  const rawText = data.choices[0].message.content;
  const cleanJsonText = rawText
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  return JSON.parse(cleanJsonText);
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "PROCESS_SUMMARY") {
    // No more checking for an API key! Just call the proxy directly.
    getSummaryFromProxy(request.content, request.isShort)
      .then((aiResult) => {
        sendResponse({ success: true, data: aiResult });
      })
      .catch((error) => {
        sendResponse({ error: error.message || "Failed to generate summary." });
      });

    return true; // Keeps the message channel open for the async response
  }
});
