chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "save-job-to-tracker",
    title: "Save job to Job Tracker",
    contexts: ["page"],
    documentUrlPatterns: ["https://www.linkedin.com/*"]
  });
});

chrome.action.onClicked.addListener((tab) => {
  if (!tab?.id) return;
  chrome.tabs.sendMessage(tab.id, { type: "SAVE_JOB_NOW" });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "save-job-to-tracker" && tab?.id) {
    chrome.tabs.sendMessage(tab.id, { type: "SAVE_JOB_NOW" });
  }
});
