// Clicking the toolbar icon opens the extension's own draft page in a new
// tab. The page itself reads ?subject=<topic> from its own URL, so a
// subject-prefilled draft can also be opened directly - e.g. by navigating
// to chrome-extension://<this-extension-id>/draft.html?subject=<topic> -
// without going through the icon at all.
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL("draft.html") });
});
