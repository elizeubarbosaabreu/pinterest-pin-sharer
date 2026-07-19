var currentProduct = null;
var allImages = [];
var imgIndex = 0;
var boards = [];

function showStatus(msg, type) {
  var el = document.getElementById('status');
  el.textContent = msg;
  el.className = 'status' + (type ? ' ' + type : '');
}

function loadBoards() {
  chrome.storage.local.get('pinterest_boards', function(data) {
    boards = data.pinterest_boards || [];
    renderBoards();
  });
}

function saveBoards() {
  chrome.storage.local.set({ pinterest_boards: boards });
}

function renderBoards() {
  var select = document.getElementById('boardSelect');
  var list = document.getElementById('boardsList');
  var currentVal = select.value;

  select.innerHTML = '<option value="">Selecione uma pasta...</option>';
  boards.forEach(function(board) {
    var opt = document.createElement('option');
    opt.value = board;
    opt.textContent = board;
    select.appendChild(opt);
  });

  if (currentVal && boards.indexOf(currentVal) !== -1) {
    select.value = currentVal;
  }

  list.innerHTML = '';
  boards.forEach(function(board) {
    var tag = document.createElement('span');
    tag.className = 'board-tag';
    tag.innerHTML = board + ' <span class="remove-board" data-board="' + board + '">&times;</span>';
    list.appendChild(tag);
  });

  document.querySelectorAll('.remove-board').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var board = this.getAttribute('data-board');
      boards = boards.filter(function(b) { return b !== board; });
      saveBoards();
      renderBoards();
    });
  });
}

function addBoard() {
  var input = prompt('Nome da pasta (board) no Pinterest:');
  if (input && input.trim()) {
    var board = input.trim();
    if (boards.indexOf(board) === -1) {
      boards.push(board);
      saveBoards();
      renderBoards();
      document.getElementById('boardSelect').value = board;
      showStatus('Pasta adicionada!');
    } else {
      showStatus('Pasta ja existe');
    }
  }
}

function updateImgNav() {
  var nav = document.getElementById('imgNav');
  var thumb = document.getElementById('imgThumb');
  var prev = document.getElementById('imgPrev');
  var next = document.getElementById('imgNext');
  var counter = document.getElementById('imgCounter');

  if (allImages.length > 1) {
    nav.style.display = 'block';
    thumb.src = allImages[imgIndex];
    thumb.onerror = function() { this.style.display = 'none'; };
    thumb.style.display = 'block';
    prev.style.display = imgIndex > 0 ? 'block' : 'none';
    next.style.display = imgIndex < allImages.length - 1 ? 'block' : 'none';
    counter.style.display = 'block';
    counter.textContent = (imgIndex + 1) + ' / ' + allImages.length;
    currentProduct.img = allImages[imgIndex];
  } else if (allImages.length === 1) {
    nav.style.display = 'block';
    thumb.src = allImages[0];
    thumb.style.display = 'block';
    prev.style.display = 'none';
    next.style.display = 'none';
    counter.style.display = 'none';
  } else {
    nav.style.display = 'none';
  }
}

function extractProduct() {
  showStatus('Extraindo dados da página...');
  document.getElementById('pinBtn').disabled = true;

  chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    var tab = tabs[0];
    if (!tab || !tab.url) {
      showStatus('Não foi possível acessar a aba', true);
      return;
    }

    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js']
    }, function() {
      if (chrome.runtime.lastError) {
        showStatus('Erro ao injetar script', true);
        return;
      }
      chrome.tabs.sendMessage(tab.id, { action: 'extract' }, function(response) {
        if (chrome.runtime.lastError || !response) {
          showStatus('Sem resposta. Recarregue a pagina.', true);
          return;
        }
        if (response.error) {
          showStatus(response.error, true);
          return;
        }
        currentProduct = response;
        allImages = response.allImages || (response.img ? [response.img] : []);
        imgIndex = 0;
        showProduct(response);
        if (allImages.length > 0) {
          updateImgNav();
        }
      });
    });
  });
}

function showProduct(data) {
  var storeColors = { 'ML': '#FFE600', 'Shopee': '#EE4D2D', 'Magalu': '#0086FF', 'Cursos24H': '#E67E22', 'Web': '#9C27B0' };
  var storeColor = storeColors[data.store] || '#888';

  var card = document.getElementById('productCard');
  card.style.display = 'block';

  var nav = document.getElementById('imgNav');
  card.insertBefore(nav, card.firstChild);

  var badge = document.createElement('span');
  badge.className = 'store-badge';
  badge.style.background = storeColor;
  badge.textContent = data.store;
  nav.insertAdjacentElement('afterend', badge);

  document.getElementById('pinTitle').value = data.title || '';
  document.getElementById('pinDesc').value = data.desc || (data.price ? 'R$ ' + data.price : '');
  document.getElementById('pinLink').value = data.link || '';

  if (data.img) {
    var preview = document.getElementById('previewImg');
    preview.src = data.img;
    preview.style.display = 'block';
  }

  document.getElementById('pinBtn').style.display = 'block';
  document.getElementById('pinBtn').disabled = false;
  document.getElementById('copyLinkBtn').style.display = 'block';
  showStatus('Dados extraidos. Edite e compartilhe!');
}

function shareToPinterest() {
  var title = document.getElementById('pinTitle').value.trim();
  var desc = document.getElementById('pinDesc').value.trim();
  var link = document.getElementById('pinLink').value.trim();
  var img = currentProduct ? currentProduct.img : '';
  var board = document.getElementById('boardSelect').value;

  if (!img) {
    showStatus('Nenhuma imagem encontrada', true);
    return;
  }

  showStatus('Baixando imagem...');

  chrome.runtime.sendMessage({ action: 'fetchImage', url: img }, function(res) {
    var imgDataUrl = (res && res.dataUrl) ? res.dataUrl : '';

    var pinData = {
      title: title,
      desc: desc,
      link: link,
      img: img,
      imgDataUrl: imgDataUrl,
      board: board
    };

    chrome.runtime.sendMessage({ action: 'storePinData', data: pinData }, function() {
      showStatus('Abrindo Pinterest...');
      setTimeout(function() {
        var pinterestUrl = 'https://www.pinterest.com/pin-creation-tool/';
        chrome.tabs.create({ url: pinterestUrl });
        showStatus('Pin enviado ao Pinterest!', 'success');
      }, 300);
    });
  });
}

function copyPinLink() {
  var link = document.getElementById('pinLink').value.trim();
  if (!link) {
    showStatus('Nenhum link para copiar', true);
    return;
  }

  navigator.clipboard.writeText(link).then(function() {
    showStatus('Link copiado!', 'success');
  }).catch(function() {
    showStatus('Erro ao copiar', true);
  });
}

document.getElementById('addBoardBtn').addEventListener('click', addBoard);
document.getElementById('pinBtn').addEventListener('click', shareToPinterest);
document.getElementById('copyLinkBtn').addEventListener('click', copyPinLink);
document.getElementById('imgPrev').addEventListener('click', function() {
  if (imgIndex > 0) { imgIndex--; updateImgNav(); }
});
document.getElementById('imgNext').addEventListener('click', function() {
  if (imgIndex < allImages.length - 1) { imgIndex++; updateImgNav(); }
});

loadBoards();
extractProduct();