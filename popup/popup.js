// Add this block inside your existing popup.js file or replace completely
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
  const statusMsg = document.getElementById('statusMessage');
  const openOptionsLink = document.getElementById('openOptions');

  let currentTabs = [];

  function setStatus(text, isError = false) {
    statusMsg.textContent = text;
    statusMsg.className = `status-box ${isError ? 'error' : 'success'}`;
    statusMsg.style.display = text ? 'block' : 'none';
  }

  // Native redirection mechanism to standard options dashboard
  openOptionsLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });

  collectTabsBtn.addEventListener('click', async () => {
    setStatus('');
    chrome.runtime.sendMessage({ action: 'getTabs' }, async (response) => {
      if (!response || response.error || response.length === 0) {
        setStatus('No valid tabs found matching filter parameters.', true);
        return;
      }
      currentTabs = response;
      collectTabsBtn.textContent = `Collected ${currentTabs.length} Tabs`;
      folderSection.style.display = 'block';
      await loadFolders();
    });
  });

  async function loadFolders() {
    chrome.runtime.sendMessage({ action: 'listFolders' }, (folders) => {
      folderList.innerHTML = '';
      if (folders && folders.length > 0) {
        folders.forEach(folder => {
          const option = document.createElement('option');
          option.value = folder.id;
          option.textContent = folder.title;
          folderList.appendChild(option);
        });
      } else {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = '-- No folders found (Create one) --';
        folderList.appendChild(option);
      }
      actionButtons.style.display = 'grid';
    });
  }

  newFolderBtn.addEventListener('click', () => {
    newFolderForm.style.display = newFolderForm.style.display === 'none' ? 'flex' : 'none';
  });

  createFolderBtn.addEventListener('click', () => {
    const folderName = folderNameInput.value.trim();
    if (!folderName) {
      setStatus('Please type a folder name.', true);
      return;
    }
    chrome.runtime.sendMessage({ action: 'createFolder', folderName }, async (newFolder) => {
      newFolderForm.style.display = 'none';
      folderNameInput.value = '';
      setStatus(`Folder "${folderName}" created.`);
      await loadFolders();
      folderList.value = newFolder.id;
    });
  });

  saveToBookmarksBtn.addEventListener('click', () => {
    const folderId = folderList.value;
    if (!folderId) {
      setStatus('Please select or create a bookmark folder first.', true);
      return;
    }
    chrome.runtime.sendMessage({ action: 'saveTabs', tabs: currentTabs, folderId }, () => {
      setStatus('Tabs successfully saved to bookmarks!');
    });
  });

  exportHTMLBtn.addEventListener('click', () => {
    const folderName = folderList.options[folderList.selectedIndex]?.text || 'Exported Tabs';
    chrome.runtime.sendMessage({ action: 'generateHTML', tabs: currentTabs, folderName }, (html) => {
      const sanitizedName = folderName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const filename = `tabs_${sanitizedName}_${new Date().toISOString().slice(0, 10)}.html`;
      chrome.runtime.sendMessage({ action: 'downloadHTML', html, filename }, () => {
        setStatus('HTML export file generated!');
      });
    });
  });

  doBothBtn.addEventListener('click', () => {
    const folderId = folderList.value;
    if (!folderId) {
      setStatus('Please select or create a bookmark folder first.', true);
      return;
    }
    const folderName = folderList.options[folderList.selectedIndex]?.text || 'Exported Tabs';
    
    chrome.runtime.sendMessage({ action: 'saveTabs', tabs: currentTabs, folderId }, () => {
      chrome.runtime.sendMessage({ action: 'generateHTML', tabs: currentTabs, folderName }, (html) => {
        const sanitizedName = folderName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        const filename = `tabs_${sanitizedName}_${new Date().toISOString().slice(0, 10)}.html`;
        chrome.runtime.sendMessage({ action: 'downloadHTML', html, filename }, () => {
          setStatus('Bookmarks saved AND HTML file exported!');
        });
      });
    });
  });
});
