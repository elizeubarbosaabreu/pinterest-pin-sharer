chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'fetchImage' && request.url) {
    fetch(request.url)
      .then(function(res) {
        if (!res.ok) throw new Error('fail');
        return res.blob();
      })
      .then(function(blob) {
        var reader = new FileReader();
        reader.onloadend = function() { sendResponse({ dataUrl: reader.result }); };
        reader.readAsDataURL(blob);
      })
      .catch(function() { sendResponse({ dataUrl: '' }); });
    return true;
  }

  if (request.action === 'storePinData') {
    chrome.storage.local.set({ pendingPin: request.data }, function() {
      sendResponse({ ok: true });
    });
    return true;
  }
});

function notifyPinterestTab(tabId) {
  chrome.storage.local.get('pendingPin', function(data) {
    if (!data.pendingPin || !data.pendingPin.title) return;
    chrome.tabs.sendMessage(tabId, { action: 'fillPin', data: data.pendingPin }, function() {
      console.log('[BG] message sent to tab', tabId);
    });
  });
}

chrome.tabs.onUpdated.addListener(function(tabId, changeInfo, tab) {
  if (changeInfo.status !== 'complete') return;
  if (!tab.url) return;
  if (tab.url.includes('pinterest.com/pin-creation-tool') ||
      tab.url.includes('pinterest.com/pin-builder')) {
    setTimeout(function() { notifyPinterestTab(tabId); }, 2000);
    setTimeout(function() { notifyPinterestTab(tabId); }, 5000);
  }
});