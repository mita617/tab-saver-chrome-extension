async function getBookmarkBarId() {
  try {
    const tree = await chrome.bookmarks.getTree();
    if (tree && tree[0].children) {
      const bar = tree[0].children.find(c => c.id === '1' || c.title.toLowerCase().includes('bar') || c.title.toLowerCase().includes('favori'));
      if (bar) return bar.id;
    }
    return '1';
  } catch (e) {
    return '1';
  }
}

// Unified filtering logic checking browser built-ins and custom user-defined strings
async function getAllTabsInCurrentWindow() {
  const currentWindow = await chrome.windows.getCurrent();
  const tabs = await chrome.tabs.query({ windowId: currentWindow.id });
  
  // Pull modern sync rules, default back to empty lists if unassigned
  const settings = await chrome.storage.sync.get({ excludedDomains: [] });
  const localExclusions = settings.excludedDomains.map(d => d.trim().toLowerCase()).filter(Boolean);

  return tabs.filter(tab => {
    if (!tab.url) return false;

    const urlLower = tab.url.toLowerCase();
    
    // Core systemic filters (handles empty/system pages across Chrome, Opera & Edge)
    if (
      urlLower.startsWith('chrome://') || 
      urlLower.startsWith('opera://') || 
      urlLower.startsWith('edge://') || 
      urlLower.startsWith('about:')
    ) {
      return false;
    }

    // Custom user domain matches
    try {
      const urlObj = new URL(tab.url);
      const host = urlObj.hostname.toLowerCase();
      
      // Matches both direct domains and parent subdomains cleanly
      const isExcluded = localExclusions.some(domain => host === domain || host.endsWith('.' + domain));
      if (isExcluded) return false;
    } catch (e) {
      // Fallback fallback boundary if URL string parsing natively breaks on a broken pattern
      return false;
    }

    return true;
  });
}

async function listBookmarkBarFolders() {
  const barId = await getBookmarkBarId();
  const children = await chrome.bookmarks.getChildren(barId);
  return children.filter(node => !node.url);
}

async function createBookmarkFolder(folderName) {
  const barId = await getBookmarkBarId();
  return await chrome.bookmarks.create({
    parentId: barId,
    title: folderName
  });
}

async function saveTabsToFolder(tabs, folderId) {
  for (const tab of tabs) {
    await chrome.bookmarks.create({
      parentId: folderId,
      title: tab.title || tab.url,
      url: tab.url
    });
  }
  return true;
}

function generateHTMLBookmarks(tabs, folderName) {
  const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>${folderName || 'Exported Tabs'}</H1>
<DL><p>
${tabs.map(tab => `    <DT><A HREF="${tab.url}">${tab.title || tab.url}</A>\n`).join('')}</DL><p>`;
  return html;
}

function downloadHTML(html, filename) {
  const blob = new Blob([html], { type: 'text/html' });
  const reader = new FileReader();
  reader.onloadend = function() {
    chrome.downloads.download({
      url: reader.result,
      filename: filename || 'bookmarks.html',
      saveAs: true
    });
  };
  reader.readAsDataURL(blob);
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sendResponse);
  return true; 
});

async function handleMessage(request, sendResponse) {
  try {
    switch (request.action) {
      case 'getTabs':
        const tabs = await getAllTabsInCurrentWindow();
        sendResponse(tabs);
        break;
      case 'listFolders':
        const folders = await listBookmarkBarFolders();
        sendResponse(folders);
        break;
      case 'createFolder':
        const newFolder = await createBookmarkFolder(request.folderName);
        sendResponse(newFolder);
        break;
      case 'saveTabs':
        const saved = await saveTabsToFolder(request.tabs, request.folderId);
        sendResponse(saved);
        break;
      case 'generateHTML':
        const html = generateHTMLBookmarks(request.tabs, request.folderName);
        sendResponse(html);
        break;
      case 'downloadHTML':
        downloadHTML(request.html, request.filename);
        sendResponse(true);
        break;
      default:
        sendResponse({ error: 'Unknown action' });
    }
  } catch (error) {
    console.error("Error in background worker:", error);
    sendResponse({ error: error.message });
  }
}
