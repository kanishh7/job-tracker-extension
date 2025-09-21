const apiUrl = document.getElementById('apiUrl');
const jwt = document.getElementById('jwt');
const status = document.getElementById('status');
const saveBtn = document.getElementById('save');

chrome.storage.sync.get(["JT_API_URL", "JT_JWT"]).then(v => {
  apiUrl.value = v.JT_API_URL || "http://localhost:4000";
  jwt.value = v.JT_JWT || "";
});

saveBtn.addEventListener('click', async () => {
  await chrome.storage.sync.set({ JT_API_URL: apiUrl.value.trim(), JT_JWT: jwt.value.trim() });
  status.textContent = "Saved!";
  setTimeout(() => status.textContent = "", 1500);
});
