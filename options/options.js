document.addEventListener('DOMContentLoaded', () => {
  const exclusionsArea = document.getElementById('exclusions');
  const saveBtn = document.getElementById('saveBtn');
  const statusDiv = document.getElementById('status');

  // Load saved preferences
  chrome.storage.sync.get({ excludedDomains: [] }, (items) => {
    exclusionsArea.value = items.excludedDomains.join('\n');
  });

  // Save updated configurations
  saveBtn.addEventListener('click', () => {
    const rawText = exclusionsArea.value;
    
    // Parse input lines, clean whitespace mutations, skip empty elements
    const lines = rawText.split('\n')
                         .map(line => line.trim().toLowerCase())
                         .filter(line => line.length > 0);

    chrome.storage.sync.set({ excludedDomains: lines }, () => {
      statusDiv.textContent = 'Configuration saved!';
      setTimeout(() => {
        statusDiv.textContent = '';
      }, 2500);
    });
  });
});
