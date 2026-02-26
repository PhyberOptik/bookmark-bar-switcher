// popup.js — Popup UI Controller
// Desc: UI for bar management, backup/restore, and golden snapshot safety net.
// Date: 2026-02-26

document.addEventListener('DOMContentLoaded', async () => {
    // ─── DOM Elements ──────────────────────────────────────────
    const mainView = document.getElementById('mainView');
    const manageView = document.getElementById('manageView');
    const barList = document.getElementById('barList');
    const createToggle = document.getElementById('createToggle');
    const createForm = document.getElementById('createForm');
    const nameInput = document.getElementById('newBarName');
    const createBtn = document.getElementById('createBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const copyCheckbox = document.getElementById('copyCurrentCheckbox');
    const colorPalette = document.getElementById('colorPalette');
    const helpBtn = document.getElementById('helpBtn');
    const backBtn = document.getElementById('backBtn');
    const bookmarkList = document.getElementById('bookmarkList');
    const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
    const openInNewTabToggle = document.getElementById('openInNewTabToggle');
    const customIconsToggle = document.getElementById('customIconsToggle');

    // ─── Settings: Open in New Tab ─────────────────────────────
    const { openInNewTab } = await chrome.storage.local.get('openInNewTab');
    openInNewTabToggle.checked = openInNewTab !== false; // Default ON

    openInNewTabToggle.addEventListener('change', async () => {
        await chrome.storage.local.set({ openInNewTab: openInNewTabToggle.checked });
    });

    // ─── Settings: Custom Bookmark Icons ────────────────────────
    const { useCustomIcons } = await chrome.storage.local.get('useCustomIcons');
    customIconsToggle.checked = useCustomIcons !== false; // Default ON

    customIconsToggle.addEventListener('change', async () => {
        await chrome.storage.local.set({ useCustomIcons: customIconsToggle.checked });
    });

    // ─── State ─────────────────────────────────────────────────
    let editingBarName = null;
    let selectedColor = '#4285f4';

    const manager = new BookmarkManager();

    try {
        await manager.init();
        await render();
    } catch (err) {
        console.error("Popup init error:", err);
        showToast(`Error: ${err.message}`, 'error');
    }

    // ─── Color Palette ─────────────────────────────────────────
    const PALETTE = BookmarkManager.DEFAULT_COLORS;

    function buildPalette(activeColor) {
        colorPalette.innerHTML = '';
        selectedColor = activeColor || PALETTE[0];

        PALETTE.forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = `color-swatch ${color === selectedColor ? 'selected' : ''}`;
            swatch.style.background = color;
            swatch.addEventListener('click', () => {
                colorPalette.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
                swatch.classList.add('selected');
                selectedColor = color;
            });
            colorPalette.appendChild(swatch);
        });
    }

    buildPalette('#4285f4');

    // ─── Render Bar List ───────────────────────────────────────
    async function render() {
        barList.innerHTML = '';
        const bars = await manager.getAvailableBars();
        const activeBarName = await manager.getActiveBarName();
        const colors = await manager.getBarColors();

        // Sync badge + icon
        await manager.updateBadge(activeBarName);
        await manager.updateIcon();

        // Build sorted list: Default first, then A-Z
        const allBars = new Set(bars);
        allBars.add(activeBarName);
        const sorted = Array.from(allBars).sort((a, b) => {
            if (a === BookmarkManager.DEFAULT_NAME) return -1;
            if (b === BookmarkManager.DEFAULT_NAME) return 1;
            return a.localeCompare(b);
        });

        // Get counts in parallel
        const counts = {};
        await Promise.all(sorted.map(async name => {
            counts[name] = await manager.getBarBookmarkCount(name);
        }));

        sorted.forEach(name => {
            const isActive = name === activeBarName;
            const color = colors[name] || '#4285f4';
            createBarItem(name, isActive, color, counts[name] || 0);
        });

        // Color the header bookmark icon to match active bar
        const headerIcon = document.getElementById('headerIcon');
        if (headerIcon) {
            headerIcon.style.color = colors[activeBarName] || '#4285f4';
        }
    }

    function createBarItem(name, isActive, color, count) {
        const li = document.createElement('li');
        li.className = `bar-item ${isActive ? 'active' : ''}`;

        li.innerHTML = `
            <div class="color-bar" style="background:${color}"></div>
            <div class="bar-info">
                <div class="color-dot" style="background:${color}"></div>
                <span class="bar-name-text">${name}</span>
                <span class="bar-count">${count}</span>
                ${isActive ? `<span class="active-indicator" style="background:${color}">Active</span>` : ''}
                <div class="spinner"></div>
            </div>
            <div class="bar-actions">
                <button class="action-btn edit-btn" title="Edit">
                    <svg class="icon-svg" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                ${isActive ? `
                    <button class="action-btn manage-btn" title="Manage bookmarks">
                        <svg class="icon-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                    </button>
                ` : ''}
                ${!isActive && name !== BookmarkManager.DEFAULT_NAME ? `
                    <button class="action-btn danger delete-btn" data-name="${name}" title="Delete">
                        <svg class="icon-svg" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                ` : ''}
            </div>
        `;

        // Click to switch
        li.querySelector('.bar-info').addEventListener('click', async () => {
            if (isActive || editingBarName) return;
            const spinner = li.querySelector('.spinner');
            spinner.style.display = 'inline-block';
            try {
                await manager.switchToBar(name);
                await render();
                showToast(`Switched to ${name}`);
            } catch (err) {
                showToast(err.message, 'error');
            } finally {
                spinner.style.display = 'none';
            }
        });

        // Edit
        li.querySelector('.edit-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            enterEditMode(name, li.querySelector('.color-dot').style.background);
        });

        // Manage
        const manageBtn = li.querySelector('.manage-btn');
        if (manageBtn) {
            manageBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openManageView();
            });
        }

        // Delete
        const deleteBtn = li.querySelector('.delete-btn');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                showConfirm(
                    'Delete Bar',
                    `Delete "${name}" and all its saved bookmarks? This cannot be undone.`,
                    async () => {
                        await manager.deleteBar(name);
                        await render();
                        showToast(`Deleted "${name}"`);
                    }
                );
            });
        }

        barList.appendChild(li);
    }

    // ─── Create / Edit ─────────────────────────────────────────

    createToggle.addEventListener('click', () => {
        editingBarName = null;
        nameInput.value = '';
        copyCheckbox.checked = false;
        copyCheckbox.parentElement.style.display = 'flex';
        createBtn.textContent = 'Create';
        buildPalette('#4285f4');
        createForm.classList.add('open');
        createToggle.style.display = 'none';
        nameInput.focus();
    });

    cancelBtn.addEventListener('click', () => {
        exitEditMode();
    });

    function enterEditMode(name, currentColor) {
        editingBarName = name;
        nameInput.value = name;
        copyCheckbox.parentElement.style.display = 'none';
        createBtn.textContent = 'Update';
        buildPalette(currentColor);
        createForm.classList.add('open');
        createToggle.style.display = 'none';
        nameInput.focus();
        nameInput.select();
    }

    function exitEditMode() {
        editingBarName = null;
        nameInput.value = '';
        createForm.classList.remove('open');
        createToggle.style.display = 'flex';
    }

    createBtn.addEventListener('click', async () => {
        const name = nameInput.value.trim();
        if (!name) {
            showToast('Please enter a name', 'error');
            return;
        }

        try {
            if (editingBarName) {
                await manager.renameBar(editingBarName, name);
                await manager.setBarColor(name, selectedColor);
                showToast(`Updated "${name}"`);
            } else {
                const shouldCopy = copyCheckbox.checked;
                await manager.createBar(name, shouldCopy, selectedColor);
                await manager.switchToBar(name);
                showToast(`Created and switched to "${name}"`);
            }
            exitEditMode();
            await render();
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    // Enter key in name input
    nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') createBtn.click();
        if (e.key === 'Escape') exitEditMode();
    });

    // ─── Help Button ───────────────────────────────────────────
    helpBtn.addEventListener('click', () => {
        chrome.tabs.create({ url: 'welcome.html' });
    });

    // ─── Restore View ──────────────────────────────────────────

    const restoreView = document.getElementById('restoreView');
    const restoreBtn = document.getElementById('restoreBtn');
    const restoreBackBtn = document.getElementById('restoreBackBtn');
    const backupListEl = document.getElementById('backupList');
    const goldenSection = document.getElementById('goldenSection');
    const exportBtn = document.getElementById('exportBtn');
    const importBtn = document.getElementById('importBtn');
    const importFile = document.getElementById('importFile');

    restoreBtn.addEventListener('click', async () => {
        mainView.style.display = 'none';
        restoreView.style.display = 'block';
        await renderGoldenSnapshot();
        await renderBackups();
    });

    restoreBackBtn.addEventListener('click', async () => {
        restoreView.style.display = 'none';
        mainView.style.display = 'block';
        await render();
    });

    function timeAgo(ts) {
        const diff = Date.now() - ts;
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return 'just now';
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        const days = Math.floor(hrs / 24);
        return `${days}d ago`;
    }

    function formatTime(ts) {
        return new Date(ts).toLocaleString(undefined, {
            month: 'short', day: 'numeric',
            hour: 'numeric', minute: '2-digit'
        });
    }

    // ─── Golden Snapshot ───────────────────────────────────────

    function exportGoldenToFile() {
        // Open a real tab for the download — popup downloads never work
        chrome.tabs.create({ url: chrome.runtime.getURL('download.html'), active: true });
    }

    async function renderGoldenSnapshot() {
        const snapshot = await manager.getGoldenSnapshot();
        if (!snapshot) {
            goldenSection.innerHTML = `
                <div class="golden-card">
                    <div class="golden-header">
                        <span class="golden-label">🛡️ Golden Snapshot</span>
                        <span class="golden-meta">None saved</span>
                    </div>
                    <div class="golden-actions">
                        <button id="goldenCreateBtn" class="btn btn-golden">Create Now</button>
                    </div>
                </div>`;
            document.getElementById('goldenCreateBtn').addEventListener('click', async () => {
                const snap = await manager.createGoldenSnapshot(true);
                exportGoldenToFile();
                showToast('Golden snapshot created!');
                await renderGoldenSnapshot();
            });
            return;
        }

        const totalCount = snapshot.totalCount || Object.values(snapshot.bars).reduce((s, i) => s + i.length, 0);
        const barSummary = Object.keys(snapshot.bars).map(name => {
            const count = snapshot.bars[name].length;
            return `${name}(${count})`;
        }).join(' · ');

        // Read saved interval preference
        const { goldenSnapshotInterval } = await chrome.storage.local.get('goldenSnapshotInterval');
        const currentInterval = goldenSnapshotInterval || 'weekly';

        goldenSection.innerHTML = `
            <div class="golden-card">
                <div class="golden-header">
                    <span class="golden-label">🛡️ Golden Snapshot</span>
                    <span class="golden-meta">${timeAgo(snapshot.timestamp)} · ${totalCount} items</span>
                </div>
                <div style="font-size:10px; color:var(--text-muted); margin-bottom:4px;">${barSummary}</div>
                <div class="golden-actions">
                    <button id="goldenUpdateBtn" class="btn btn-golden">Update Now</button>
                    <button id="goldenRestoreBtn" class="btn btn-secondary">Restore Golden</button>
                </div>
                <div class="golden-interval">
                    <span>Auto-refresh:</span>
                    <select id="goldenIntervalSelect">
                        <option value="daily" ${currentInterval === 'daily' ? 'selected' : ''}>Daily</option>
                        <option value="weekly" ${currentInterval === 'weekly' ? 'selected' : ''}>Weekly</option>
                        <option value="monthly" ${currentInterval === 'monthly' ? 'selected' : ''}>Monthly</option>
                    </select>
                </div>
            </div>`;

        document.getElementById('goldenIntervalSelect').addEventListener('change', async (e) => {
            await chrome.storage.local.set({ goldenSnapshotInterval: e.target.value });
            showToast(`Golden snapshot set to ${e.target.value}`);
        });

        document.getElementById('goldenUpdateBtn').addEventListener('click', () => {
            showConfirm(
                'Update Golden Snapshot',
                'This will overwrite the current golden snapshot with the current state of all bars. Continue?',
                async () => {
                    const snap = await manager.createGoldenSnapshot(true);
                    exportGoldenToFile();
                    showToast('Golden snapshot updated!');
                    await renderGoldenSnapshot();
                },
                'Update', 'btn-golden'
            );
        });

        document.getElementById('goldenRestoreBtn').addEventListener('click', () => {
            showConfirm(
                'Restore from Golden Snapshot',
                `This will restore ALL bars from the golden snapshot (${totalCount} items, ${formatTime(snapshot.timestamp)}). Current bookmarks will be replaced. Continue?`,
                async () => {
                    await manager.restoreFromGoldenSnapshot();
                    showToast('Restored from golden snapshot!');
                    restoreView.style.display = 'none';
                    mainView.style.display = 'block';
                    await render();
                },
                'Restore', 'btn-primary'
            );
        });
    }

    // ─── Rolling Backups ───────────────────────────────────────

    async function renderBackups() {
        backupListEl.innerHTML = '';
        const backups = await manager.getBackups();

        if (backups.length === 0) {
            backupListEl.innerHTML = '<div class="no-backups">No backups yet.<br>Backups are created automatically<br>before each switch or delete.</div>';
            return;
        }

        backups.forEach(b => {
            const card = document.createElement('div');
            card.className = 'backup-card';

            const barsHtml = b.barNames.map(name => {
                const color = b.barColors[name] || '#888888';
                return `<span class="backup-bar-tag" data-backup-id="${b.id}" data-bar-name="${name}" data-bar-color="${color}" title="Restore ${name} (${b.barCounts[name]} items)" style="background: ${color}33; color: ${color}">${name} (${b.barCounts[name]})</span>`;
            }).join('');

            card.innerHTML = `
                <div class="backup-meta">
                    <span class="backup-time">${formatTime(b.timestamp)}</span>
                    <span class="backup-age">${timeAgo(b.timestamp)}</span>
                </div>
                <div class="backup-bars">${barsHtml}</div>
                <button class="backup-restore-all" data-backup-id="${b.id}">Restore All Bars</button>
            `;

            // Per-bar restore
            card.querySelectorAll('.backup-bar-tag').forEach(tag => {
                tag.addEventListener('click', () => {
                    const barName = tag.dataset.barName;
                    const backupId = tag.dataset.backupId;
                    showConfirm(
                        'Restore Bar',
                        `Restore "${barName}" from this backup? Current "${barName}" bookmarks will be replaced.`,
                        async () => {
                            await manager.restoreFromBackup(backupId, barName);
                            showToast(`Restored "${barName}"`);
                            await renderBackups();
                        },
                        'Restore', 'btn-primary'
                    );
                });
            });

            // Full restore
            card.querySelector('.backup-restore-all').addEventListener('click', () => {
                showConfirm(
                    'Full Restore',
                    `Restore ALL bars from this backup? This will replace all current bookmarks.`,
                    async () => {
                        await manager.restoreFromBackup(b.id);
                        showToast('All bars restored!');
                        restoreView.style.display = 'none';
                        mainView.style.display = 'block';
                        await render();
                    },
                    'Restore', 'btn-primary'
                );
            });

            backupListEl.appendChild(card);
        });
    }

    // Export
    exportBtn.addEventListener('click', async () => {
        try {
            const json = await manager.exportBackupJSON();
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `bookmark_backup_${new Date().toISOString().slice(0,10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('Backup exported!');
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    // Import
    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const text = await file.text();
            const count = await manager.importBackupJSON(text);
            showToast(`Imported ${count} backup(s)`);
            await renderBackups();
        } catch (err) {
            showToast(`Import error: ${err.message}`, 'error');
        }
        importFile.value = '';
    });

    // ─── Manage View ───────────────────────────────────────────

    async function openManageView() {
        mainView.style.display = 'none';
        manageView.style.display = 'block';
        await renderBookmarks();
    }

    backBtn.addEventListener('click', async () => {
        manageView.style.display = 'none';
        mainView.style.display = 'block';
        await render(); // Refresh counts
    });

    async function renderBookmarks() {
        bookmarkList.innerHTML = '';
        const children = await chrome.bookmarks.getChildren(BookmarkManager.BAR_ID);

        if (children.length === 0) {
            bookmarkList.innerHTML = '<div style="padding:20px; color:var(--text-muted); text-align:center; font-size:12px;">Bar is empty</div>';
            return;
        }

        children.forEach(node => {
            const div = document.createElement('div');
            div.className = 'bookmark-item';
            const icon = node.url ? '🔗' : '📁';
            div.innerHTML = `
                <input type="checkbox" class="bm-check" value="${node.id}">
                <span class="bookmark-icon">${icon}</span>
                <span class="bookmark-title" title="${node.title}">${node.title}</span>
            `;
            bookmarkList.appendChild(div);
        });
    }

    deleteSelectedBtn.addEventListener('click', async () => {
        const checked = document.querySelectorAll('.bm-check:checked');
        if (checked.length === 0) {
            showToast('No items selected', 'error');
            return;
        }

        showConfirm(
            'Delete Bookmarks',
            `Delete ${checked.length} selected bookmark${checked.length > 1 ? 's' : ''}? This cannot be undone.`,
            async () => {
                const ids = Array.from(checked).map(cb => cb.value);
                await manager.deleteBookmarks(ids);
                await renderBookmarks();
                showToast(`Deleted ${ids.length} item${ids.length > 1 ? 's' : ''}`);
            }
        );
    });

    // ─── Toast Notification ────────────────────────────────────

    function showToast(text, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = text;
        toast.className = `toast ${type} show`;
        setTimeout(() => toast.classList.remove('show'), 2500);
    }

    // ─── Confirm Dialog ────────────────────────────────────────

    function showConfirm(title, message, onConfirm, buttonLabel = 'Delete', buttonClass = 'btn-danger') {
        const overlay = document.getElementById('confirmOverlay');
        document.getElementById('confirmTitle').textContent = title;
        document.getElementById('confirmMessage').textContent = message;
        overlay.classList.add('open');

        const okBtn = document.getElementById('confirmOk');
        const cancelConfirmBtn = document.getElementById('confirmCancel');

        // Clone to remove old listeners
        const newOk = okBtn.cloneNode(true);
        const newCancel = cancelConfirmBtn.cloneNode(true);
        okBtn.replaceWith(newOk);
        cancelConfirmBtn.replaceWith(newCancel);

        // Set button text and style
        newOk.textContent = buttonLabel;
        newOk.className = `btn ${buttonClass}`;

        newCancel.addEventListener('click', () => overlay.classList.remove('open'));
        newOk.addEventListener('click', async () => {
            overlay.classList.remove('open');
            try {
                await onConfirm();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    }
});
