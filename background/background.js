// Get all tabs in the current window
async function getAllTabsInCurrentWindow() {
  const [currentWindow] = await chrome.windows.getCurrent();
  const tabs = await chrome.tabs.query({ windowId: currentWindow.id });
  return tabs.filter(tab => tab.url && !tab.url.startsWith('chrome://'));
}

// List all bookmark folders on the Bookmark Bar
async function listBookmarkBarFolders() {
  const bookmarkBar = await chrome.bookmarks.getChildren('1'); // '1' is the Bookmark Bar ID
  return bookmarkBar.filter(node => node.children);
}

// Create a new folder on the Bookmark Bar
async function createBookmarkFolder(folderName) {
  return chrome.bookmarks.create({
    parentId: '1', // Bookmark Bar
    title: folderName
  });
}

// Save a list of tabs to a bookmark folder
async function saveTabsToFolder(tabs, folderId) {
  for (const tab of tabs) {
    await chrome.bookmarks.create({
      parentId: folderId,
      title: tab.title,
      url: tab.url
    });
  }
}

// Generate HTML bookmarks file content
function generateHTMLBookmarks(tabs, folderName) {
  const date = new Date().toISOString();
  const html = `
<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>${folderName || 'Exported Tabs'}</H1>
<DL><p>
    ${tabs.map(tab => `
    <DT><A HREF="${tab.url}">${tab.title}</A>
    <DD>${tab.url}
    `).join('')}
</DL><p>
  `;
  return html;
}

// Download the HTML file
function downloadHTML(html, filename) {
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  chrome.downloads.download({
    url: url,
    filename: filename || 'bookmarks.html',
    saveAs: true
  });
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  (async () => {
    switch (request.action) {
      case 'getTabs':
        sendResponse(await getAllTabsInCurrentWindow());
        break;
      case 'listFolders':
        sendResponse(await listBookmarkBarFolders());
        break;
      case 'createFolder':
        sendResponse(await createBookmarkFolder(request.folderName));
        break;
      case 'saveTabs':
        await saveTabsToFolder(request.tabs, request.folderId);
        sendResponse(true);
        break;
      case 'generateHTML':
        sendResponse(generateHTMLBookmarks(request.tabs, request.folderName));
        break;
      case 'downloadHTML':
        downloadHTML(request.html, request.filename);
        sendResponse(true);
        break;
    }
  })();
  return true; // Required for async sendResponse
});