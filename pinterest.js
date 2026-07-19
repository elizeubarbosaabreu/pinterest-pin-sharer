console.log('[Pinterest Sharer] content script loaded on', location.href);

function base64toBlob(b64) {
  var parts = b64.split(',');
  var mime = (parts[0].match(/data:([^;]+)/) || [])[1] || 'image/png';
  var raw = atob(parts[1]);
  var arr = new Uint8Array(raw.length);
  for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

function execInsert(el, val) {
  el.focus();
  el.innerHTML = '';
  document.execCommand('insertText', false, val);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

function setInputValue(el, val) {
  el.focus();
  el.select();
  document.execCommand('insertText', false, val);
  var ns = Object.getOwnPropertyDescriptor(
    el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value'
  );
  if (ns && ns.set) ns.set.call(el, val); else el.value = val;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

function getAllEditableFields() {
  var results = [];
  document.querySelectorAll('[contenteditable="true"], [contenteditable=""]').forEach(function(el) {
    var rect = el.getBoundingClientRect();
    if (rect.height < 5 || rect.width < 5) return;
    results.push({
      el: el, tag: el.tagName, top: rect.top, left: rect.left,
      aria: el.getAttribute('aria-label') || '',
      placeholder: el.getAttribute('data-placeholder') || el.getAttribute('placeholder') || '',
      testId: el.getAttribute('data-test-id') || el.getAttribute('data-testid') || '',
      text: el.textContent.substring(0, 30),
      editable: true
    });
  });
  document.querySelectorAll('input, textarea').forEach(function(el) {
    var tp = el.type || '';
    if (tp === 'file' || tp === 'hidden' || tp === 'checkbox' || tp === 'radio') return;
    var rect = el.getBoundingClientRect();
    if (rect.height < 5 || rect.width < 5) return;
    results.push({
      el: el, tag: el.tagName, top: rect.top, left: rect.left,
      aria: el.getAttribute('aria-label') || '',
      placeholder: el.placeholder || '',
      testId: el.getAttribute('data-test-id') || el.getAttribute('data-testid') || '',
      name: el.name || '',
      editable: false
    });
  });
  return results;
}

function fillForm(pinData) {
  console.log('[Pinterest Sharer] filling form...', pinData.title);

  var fields = getAllEditableFields();
  fields.forEach(function(f, i) {
    console.log('[Pinterest Sharer] field#' + i + ':', f.tag, 'aria="' + f.aria + '"', 'ph="' + f.placeholder + '"', 'tid="' + f.testId + '"', 'text="' + f.text + '"', 'top=' + Math.round(f.top));
  });

  var titleInput = document.querySelector('#storyboard-selector-title');
  var descInput = null;
  var linkInput = null;

  fields.forEach(function(f) {
    var a = (f.aria + ' ' + f.placeholder + ' ' + f.testId + ' ' + f.name).toLowerCase();
    if (!descInput && (a.includes('desc') || a.includes('descri') || a.includes('note') || f.tag === 'TEXTAREA')) {
      descInput = f;
    }
    if (!linkInput && (a.includes('link') || a.includes('url') || a.includes('site') || a.includes('destination'))) {
      linkInput = f;
    }
  });

  console.log('[Pinterest Sharer] FOUND:', {
    title: titleInput ? titleInput.tag + ' "' + titleInput.aria + '"' : 'NONE',
    desc: descInput ? descInput.tag + ' "' + descInput.aria + '"' : 'NONE',
    link: linkInput ? linkInput.tag + ' "' + linkInput.aria + '"' : 'NONE'
  });

  if (titleInput) {
    execInsert(titleInput, pinData.title || '');
    console.log('[Pinterest Sharer] title SET:', pinData.title);
  }

  if (descInput) {
    if (descInput.editable) {
      execInsert(descInput.el, pinData.desc || '');
    } else {
      setInputValue(descInput.el, pinData.desc || '');
    }
    console.log('[Pinterest Sharer] description SET');
  }

  if (linkInput) {
    setInputValue(linkInput.el, pinData.link || '');
    console.log('[Pinterest Sharer] link SET');
  }

  var fileInput = document.querySelector('input[type="file"]');
  if (fileInput && pinData.imgDataUrl) {
    var blob = base64toBlob(pinData.imgDataUrl);
    var file = new File([blob], 'pin-image.png', { type: 'image/png' });
    var dt = new DataTransfer();
    dt.items.add(file);
    fileInput.files = dt.files;
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    fileInput.dispatchEvent(new Event('input', { bubbles: true }));
    console.log('[Pinterest Sharer] image SET, size:', file.size);
  }
}

function waitForFormAndFill(pinData, maxWait) {
  maxWait = maxWait || 20000;
  var elapsed = 0;

  function check() {
    elapsed += 1000;
    var fields = getAllEditableFields();
    var hasFile = !!document.querySelector('input[type="file"]');
    console.log('[Pinterest Sharer] waiting... fields:', fields.length, 'file:', hasFile, 'ms:', elapsed);

    if (hasFile || fields.length >= 2) {
      setTimeout(function() { fillForm(pinData); }, 1500);
      return;
    }

    if (elapsed < maxWait) {
      setTimeout(check, 1000);
    } else {
      console.log('[Pinterest Sharer] timeout');
      fillForm(pinData);
    }
  }
  check();
}

chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'fillPin') {
    console.log('[Pinterest Sharer] received fillPin message');
    waitForFormAndFill(request.data);
    sendResponse({ ok: true });
  }
});

console.log('[Pinterest Sharer] listener ready');