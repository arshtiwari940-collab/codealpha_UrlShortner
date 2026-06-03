let linksList = [];

function notify(text, status = 'success') {
  const area = document.getElementById('toast-stack');
  if (!area) return;

  const card = document.createElement('div');
  const isSucc = status === 'success';
  
  card.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl transition-all duration-300 transform translate-y-2 opacity-0 select-none max-w-sm ${
    isSucc 
      ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100'
      : 'bg-rose-950/90 border-rose-500/40 text-rose-100'
  }`;
  
  const iconName = isSucc ? 'check-circle' : 'alert-circle';
  const iconColor = isSucc ? 'text-emerald-400' : 'text-rose-400';
  
  card.innerHTML = `
    <i data-lucide="${iconName}" class="w-5 h-5 shrink-0 ${iconColor}"></i>
    <span class="text-xs font-semibold leading-relaxed">${text}</span>
  `;
  
  area.appendChild(card);
  lucide.createIcons();

  setTimeout(() => {
    card.classList.remove('translate-y-2', 'opacity-0');
  }, 10);

  setTimeout(() => {
    card.classList.add('translate-y-2', 'opacity-0');
    setTimeout(() => card.remove(), 300);
  }, 3500);
}

async function loadLinks() {
  try {
    const res = await fetch('/api/urls');
    if (!res.ok) throw new Error('fetch issue');
    linksList = await res.json();
    
    updateCounters();
    drawLinks();
  } catch (e) {
    console.error('load failed:', e);
    notify('Unable to fetch links from server.', 'error');
  }
}

function updateCounters() {
  const textTotal = document.getElementById('stat-total-links');
  const textClicks = document.getElementById('stat-total-clicks');
  
  if (textTotal) {
    textTotal.textContent = linksList.length;
  }
  if (textClicks) {
    const totalClicks = linksList.reduce((val, item) => val + (item.clicks || 0), 0);
    textClicks.textContent = totalClicks.toLocaleString();
  }
}

function drawLinks() {
  const query = document.getElementById('search-input').value.toLowerCase();
  const sorting = document.getElementById('sort-select').value;
  const listDiv = document.getElementById('url-list-container');
  
  if (!listDiv) return;

  let items = linksList.filter(item => {
    const codeMatch = item.code.toLowerCase().includes(query);
    const urlMatch = item.originalUrl.toLowerCase().includes(query);
    const titleMatch = (item.title || '').toLowerCase().includes(query);
    return codeMatch || urlMatch || titleMatch;
  });

  if (sorting === 'newest') {
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } else if (sorting === 'clicks') {
    items.sort((a, b) => (b.clicks || 0) - (a.clicks || 0));
  } else if (sorting === 'title') {
    items.sort((a, b) => {
      const nameA = (a.title || a.code).toLowerCase();
      const nameB = (b.title || b.code).toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }

  document.getElementById('link-count').textContent = `${items.length} ${items.length === 1 ? 'link' : 'links'}`;

  if (items.length === 0) {
    listDiv.innerHTML = `
      <div class="text-center py-10 text-slate-500 bg-slate-900/10 rounded-xl border border-slate-800/40">
        <i data-lucide="layers" class="w-6 h-6 mx-auto mb-2 text-slate-600"></i>
        <p class="text-xs">No matching links found.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  listDiv.innerHTML = items.map(lnk => {
    const domain = lnk.originalUrl ? lnk.originalUrl.replace(/^https?:\/\//i, '').split('/')[0] : '';
    const outputLink = `${window.location.origin}/${lnk.code}`;
    
    return `
      <div class="group p-4.5 rounded-xl border bg-slate-900/10 border-slate-800/80 hover:border-slate-800 hover:bg-slate-800/20 shadow-sm relative overflow-hidden text-left transition-all duration-200">
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1 min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <h3 class="text-xs font-bold text-slate-400 font-mono tracking-wider uppercase">
                ${lnk.title || 'Untitled Webpage'}
              </h3>
              <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider bg-slate-950 border border-slate-800 text-slate-500 font-mono">
                <i data-lucide="eye" class="w-2.5 h-2.5"></i>
                ${lnk.clicks || 0}
              </span>
            </div>
            
            <p class="text-sm font-bold text-white tracking-tight truncate font-mono">
              ${outputLink.replace(/^https?:\/\//i, '')}
            </p>
            
            <p class="text-[11px] text-slate-500 truncate font-mono flex items-center gap-1">
              <i data-lucide="corner-down-right" class="w-3 h-3 text-slate-600"></i>
              ${domain}
            </p>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <button
              onclick="window.copyToClipboard('${outputLink}', '${lnk.code}')"
              title="Copy link to clipboard"
              class="p-2 rounded-lg bg-slate-950 border border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors cursor-pointer"
            >
              <i data-lucide="copy" class="w-3.5 h-3.5" id="copy-icon-${lnk.code}"></i>
            </button>
            
            <a
              href="${outputLink}"
              target="_blank"
              rel="noopener noreferrer"
              title="Open link"
              class="p-2 rounded-lg bg-slate-950 border border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition cursor-pointer"
            >
              <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
            </a>
            
            <button
              onclick="window.deleteLink('${lnk.code}')"
              title="Delete this link"
              class="p-2 rounded-lg bg-slate-950 border border-slate-800/80 text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 hover:border-rose-950/40 transition cursor-pointer"
            >
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
  
  lucide.createIcons();
}

window.copyToClipboard = function(text, key) {
  navigator.clipboard.writeText(text).then(() => {
    notify('Short URL copied to clipboard!', 'success');
    
    const icon = document.getElementById(`copy-icon-${key}`);
    if (icon) {
      icon.setAttribute('data-lucide', 'check');
      lucide.createIcons();
      setTimeout(() => {
        icon.setAttribute('data-lucide', 'copy');
        lucide.createIcons();
      }, 1500);
    }
  }).catch(() => {
    notify('Could not copy link.', 'error');
  });
};

window.deleteLink = async function(code) {
  if (!confirm(`Are you sure you want to permanently delete /${code}?`)) {
    return;
  }

  try {
    const res = await fetch(`/api/urls/${code}`, { method: 'DELETE' });
    const data = await res.json();
    
    if (data.success) {
      notify(`Deleted link /${code}`, 'success');
      loadLinks();
    } else {
      notify(data.error || 'Could not delete link.', 'error');
    }
  } catch (err) {
    notify('Network error when deleting.', 'error');
  }
};

document.getElementById('search-input').addEventListener('input', () => {
  drawLinks();
});

document.getElementById('sort-select').addEventListener('change', () => {
  drawLinks();
});

const form = document.getElementById('shorten-form');
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const originalUrl = document.getElementById('url-input').value.trim();
  const btn = document.getElementById('submit-btn');
  const btnText = document.getElementById('submit-text');

  if (!originalUrl) return;

  btn.disabled = true;
  btnText.textContent = 'Analyzing link...';

  try {
    const res = await fetch('/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalUrl })
    });

    const data = await res.json();

    if (res.ok) {
      notify('Link shortened successfully!', 'success');
      document.getElementById('url-input').value = '';
      await loadLinks();
    } else {
      notify(data.error || 'Server error shortening the link.', 'error');
    }
  } catch (err) {
    notify('Request timed out or offline. Try again.', 'error');
  } finally {
    btn.disabled = false;
    btnText.textContent = 'Create Shortened Link';
  }
});

window.addEventListener('DOMContentLoaded', () => {
  loadLinks();
});
