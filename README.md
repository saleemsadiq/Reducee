# Reducee: AI Page Summarizer

Reducee is a lightweight, secure Chrome Extension built on Manifest V3 that extracts meaningful content from any webpage and generates a structured, bulleted summary using AI.

Setup

1. **Clone or Download the Repository:**
   Save the `reducee` folder to your local machine.
2. **Load the Extension in Chrome:**
   - Open Google Chrome and navigate to `chrome://extensions/`.
   - Toggle **Developer mode** ON (top right corner).
   - Click **Load unpacked** (top left).
   - Select the `reducee` folder.
3. **Configure the AI API:**
   - Go to [Google AI Studio](https://aistudio.google.com/) and generate a free API key.
   - Right-click the Reducee extension icon in your Chrome toolbar and select **Options**.
   - Paste your API key and click **Save**.
4. **Use the Extension:**
   - Navigate to any article or blog post.
   - Click the extension icon and hit **Summarize Page**.

Architecture Explanation

This extension strictly follows the Chrome Manifest V3 architecture, ensuring a clear separation of concerns:

* **`manifest.json`**: Acts as the blueprint, defining strict permissions (`activeTab`, `storage`, `scripting`) and registering the background worker.
* **Popup (`popup.js`, `popup.html`)**: The user interface. It acts as the controller, taking user input, requesting content extraction, and rendering the final AI data.
* **Content Script (`content.js`)**: Injected into the active tab upon request. It uses DOM heuristics to scrape readable text (preferring `<article>`, `<h1>-<h3>`, and `<p>` tags) while stripping out navigation and footer clutter.
* **Background Service Worker (`background.js`)**: The secure orchestrator. It handles the external network request to the AI provider, keeping API logic entirely isolated from the webpage DOM.

AI Integration Explanation

The extension integrates with Google's **Gemini 2.5 Flash API** via a RESTful `fetch` POST request.
1. The background script constructs a strict prompt wrapping the scraped webpage text.
2. The prompt forces the AI model to return a structured JSON response containing: `readingTime`, `summary` (array), and `insights` (array).
3. The background script parses this JSON and sends it to the popup, bypassing the need for complex string parsing on the frontend.

Security Decisions

Security was a primary focus during development, specifically adhering to the "Bring Your Own Key" (BYOK) model:

* **No Hardcoded Secrets:** API keys are never stored in the source code. The user must provide their own key via the Extension Options page.
* **Secure Storage:** The API key is stored using `chrome.storage.local`, ensuring it remains sandboxed within the user's browser environment.
* **XSS Prevention:** When rendering the AI's response, the popup script strictly uses `document.createElement()` and `.textContent`. By avoiding `.innerHTML`, the extension is protected against Cross-Site Scripting (XSS) attacks, even if the AI hallucinates or returns malicious code scraped from the target webpage.

Trade-offs

* **Vanilla JS/CSS vs. Frameworks:** To keep the extension lightweight, performant, and easily auditable, it was built using 100% Vanilla JavaScript and CSS. While a framework like React or Tailwind might speed up complex UI development, it would introduce heavy build steps and a larger bundle size unnecessary for a simple popup interface.
* **Heuristic DOM Parsing vs. Readability.js:** The content script uses custom, lightweight DOM selection rules to extract text rather than importing a heavy parsing library like Mozilla's `Readability.js`. While `Readability.js` is more robust for edge-case websites, our custom heuristic approach keeps the extension footprint minimal and executes significantly faster.
* **Caching vs. Real-time Refresh:** The extension caches summaries per URL in local storage. While this means a user won't get a "fresh" summary if a webpage updates dynamically, it dramatically reduces duplicate API calls, saving the user's rate limits and bandwidth.
