document.addEventListener('DOMContentLoaded', () => {
  const collectTabsBtn = document.getElementById('collectTabs');
  const folderSection = document.getElementById('folderSection');
  const folderList = document.getElementById('folderList');
  const newFolderBtn = document.getElementById('newFolder');
  const newFolderForm = document.getElementById('newFolderForm');
  const folderNameInput = document.getElementById('folderName');
  const createFolderBtn = document.getElementById('createFolder');
  const actionButtons = document.getElementById('actionButtons');
  const saveToBookmarksBtn = document.getElementById('saveToBookmarks');
  const exportHTMLBtn = document.getElementById('exportHTML');
  const doBothBtn = document.getElementById('doBoth');

  let currentTabs = [];
  let currentFolderId = null;

  // Step 1: Collect tabs
  collectTabsBtn.addEventListener('click', async () => {
    currentTabs = await chrome.runtime.sendMessage({ action: 'getTabs' });
    folderSection.style.display = 'block';
    await loadFolders();
  });

  // Step 2: Load existing folders
  async function loadFolders() {
    const folders = await chrome.runtime.sendMessage({ action: 'listFolders' });
    folderList.innerHTML = '';
    folders.forEach(folder => {
      const option = document.createElement('option');
      option.value = folder.id;
      option.textContent = folder.title;
      folderList.appendChild(option);
    });
    actionButtons.style.display = 'block';
  }

  // Step 3: New folder
  newFolderBtn.addEventListener('click', () => {
    newFolderForm.style.display = 'block';
  });

  createFolderBtn.addEventListener('click', async () => {
    const folderName = folderNameInput.value.trim();
    if (!folderName) return;
    const newFolder = await chrome.runtime.sendMessage({
      action: 'createFolder',
      folderName
    });
    newFolderForm.style.display = 'none';
    folderNameInput.value = '';
    await loadFolders();
    folderList.value = newFolder.id;
  });

  // Step 4: Save to bookmarks
  saveToBookmarksBtn.addEventListener('click', async () => {
    const folderId = folderList.value;
    if (!folderId) return;
    await chrome.runtime.sendMessage({
      action: 'saveTabs',
      tabs: currentTabs,
      folderId
    });
    alert('Tabs saved to bookmarks!');
  });

  // Step 5: Export as HTML
  exportHTMLBtn.addEventListener('click', async () => {
    const folderName = folderList.options[folderList.selectedIndex]?.text || 'Exported Tabs';
    const html = await chrome.runtime.sendMessage({
      action: 'generateHTML',
      tabs: currentTabs,
      folderName
    });
    await chrome.runtime.sendMessage({
      action: 'downloadHTML',
      html,
      filename: `${folderName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.html`
    });
  });

  // Step 6: Do both
  doBothBtn.addEventListener('click', async () => {
    const folderId = folderList.value;
    if (!folderId) return;
    const folderName = folderList.options[folderList.selectedIndex]?.text || 'Exported Tabs';
    await chrome.runtime.sendMessage({
      action: 'saveTabs',
      tabs: currentTabs,
      folderId
    });
    const html = await chrome.runtime.sendMessage({
      action: 'generateHTML',
      tabs: currentTabs,
      folderName
    });
    await chrome.runtime.sendMessage({
      action: 'downloadHTML',
      html,
      filename: `${folderName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.html`
    });
    alert('Tabs saved to bookmarks and exported as HTML!');
  });
});