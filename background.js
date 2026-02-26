// background.js — Service Worker
// Desc: Startup, install, keyboard shortcuts, context menu, and bookmark interception.
//       Added favicon seeding on install/update for indicator bookmarks.
// Date: 2026-02-26

try {
    importScripts('bookmark_manager.js', 'migrate_once.js', 'recover_bookmarks.js');
} catch (e) {
    console.error("Failed to load scripts:", e);
}

// ─── Startup: Restore state after Chrome restart ───────────────

chrome.runtime.onStartup.addListener(async () => {
    console.log("BookmarkSwitcher: onStartup fired");
    try {
        const manager = new BookmarkManager();
        await manager.init();

        // Integrity check: if bar is empty, auto-restore
        const result = await manager.verifyIntegrity();
        if (result.repaired) {
            console.log(`BookmarkSwitcher: Restored ${result.itemsRestored} items to "${result.barName}"`);
        }

        const activeBarName = await manager.getActiveBarName();
        await manager.updateBadge(activeBarName);
        await manager.updateIcon();
        await manager.updateBarIndicator(activeBarName);

        // Auto-backup on startup (with pre-validation gate)
        await manager.createBackup();

        // Golden snapshot refresh check — opens download tab if due
        const gsResult = await manager.maybeRefreshGoldenSnapshot();
        console.log('BookmarkSwitcher: Golden snapshot check:', gsResult.action, gsResult.reason);

        if (gsResult.action !== 'not_due') {
            // Store status for download.html to read
            await chrome.storage.local.set({ _goldenExportStatus: gsResult });
            chrome.tabs.create({
                url: chrome.runtime.getURL('download.html'),
                active: gsResult.action === 'gate_blocked' // Bring to front if there's a warning
            });
        }

        // Rebuild context menu
        await buildContextMenu(manager);

        console.log(`BookmarkSwitcher: Startup complete. Active bar: ${activeBarName}`);
    } catch (err) {
        console.error("BookmarkSwitcher: Startup error:", err);
    }
});

// ─── Install: First-time setup ─────────────────────────────────

chrome.runtime.onInstalled.addListener(async (details) => {
    console.log("BookmarkSwitcher: onInstalled", details.reason);

    const manager = new BookmarkManager();
    await manager.init();

    if (details.reason === 'install') {
        chrome.tabs.create({ url: 'welcome.html' });
    }

    const activeBarName = await manager.getActiveBarName();
    await manager.updateBadge(activeBarName);
    await manager.updateIcon();

    // Seed the indicator bookmark favicon on install/update
    await manager.updateBarIndicator(activeBarName);

    // Clean up any legacy marker bookmarks
    await cleanupLegacyMarkers();

    // Build context menu
    await buildContextMenu(manager);
});

// ─── Keyboard Shortcuts ────────────────────────────────────────

chrome.commands.onCommand.addListener(async (command) => {
    const manager = new BookmarkManager();
    await manager.init();

    const bars = await manager.getAvailableBars();
    const activeBarName = await manager.getActiveBarName();

    // Build sorted list: Default first, then A-Z
    const allBars = new Set(bars);
    allBars.add(activeBarName);
    const sorted = Array.from(allBars).sort((a, b) => {
        if (a === BookmarkManager.DEFAULT_NAME) return -1;
        if (b === BookmarkManager.DEFAULT_NAME) return 1;
        return a.localeCompare(b);
    });

    let targetIndex = -1;
    if (command === 'switch_1') targetIndex = 0;
    if (command === 'switch_2') targetIndex = 1;
    if (command === 'switch_3') targetIndex = 2;

    if (targetIndex !== -1 && targetIndex < sorted.length) {
        const target = sorted[targetIndex];
        console.log(`Command ${command} → ${target}`);
        try {
            await manager.switchToBar(target);
            await manager.updateBadge(target);
            await manager.updateIcon();
            await buildContextMenu(manager);
        } catch (err) {
            console.error("Switch error:", err);
        }
    }
});

// ─── Context Menu (Right-click on Extension Icon) ──────────────

async function buildContextMenu(manager) {
    // Remove all existing items
    await chrome.contextMenus.removeAll();

    const bars = await manager.getAvailableBars();
    const activeBarName = await manager.getActiveBarName();

    const allBars = new Set(bars);
    allBars.add(activeBarName);
    const sorted = Array.from(allBars).sort((a, b) => {
        if (a === BookmarkManager.DEFAULT_NAME) return -1;
        if (b === BookmarkManager.DEFAULT_NAME) return 1;
        return a.localeCompare(b);
    });

    for (const barName of sorted) {
        const prefix = barName === activeBarName ? '✓ ' : '   ';
        chrome.contextMenus.create({
            id: `switch_${barName}`,
            title: `${prefix}${barName}`,
            contexts: ['action'] // Only on extension icon right-click
        });
    }
}

chrome.contextMenus.onClicked.addListener(async (info) => {
    if (!info.menuItemId.startsWith('switch_')) return;

    const targetName = info.menuItemId.replace('switch_', '');
    const manager = new BookmarkManager();
    await manager.init();

    try {
        await manager.switchToBar(targetName);
        await manager.updateBadge(targetName);
        await manager.updateIcon();
        await buildContextMenu(manager);
    } catch (err) {
        console.error("Context menu switch error:", err);
    }
});

// ─── Open Bookmarks in New Tab ─────────────────────────────────

chrome.webNavigation.onCommitted.addListener(async (details) => {
    // Only act on bookmark clicks in the main frame
    if (details.frameId !== 0) return;
    if (details.transitionType !== 'auto_bookmark') return;

    // Check user preference
    const { openInNewTab } = await chrome.storage.local.get('openInNewTab');
    if (openInNewTab === false) return; // Default is ON (true/undefined both count as on)

    const url = details.url;

    // Don't intercept chrome:// or extension internal pages
    if (url.startsWith('chrome://') || url.startsWith('chrome-extension://')) return;

    try {
        // Open in new tab
        await chrome.tabs.create({ url, active: true });
        // Navigate original tab back (restore previous page)
        await chrome.tabs.goBack(details.tabId);
    } catch (e) {
        // If goBack fails (e.g., no history), just leave it
        console.log("New tab redirect: goBack not available", e);
    }
});

// ─── Legacy Cleanup ────────────────────────────────────────────

async function cleanupLegacyMarkers() {
    try {
        const children = await chrome.bookmarks.getChildren(BookmarkManager.BAR_ID);
        const markers = children.filter(c => c.url && (
            c.url.includes('marker.html?bar=') ||
            c.url.includes('bookmark-switcher-state')
        ));
        for (const m of markers) {
            await chrome.bookmarks.remove(m.id);
        }
        if (markers.length > 0) {
            console.log(`BookmarkSwitcher: Cleaned up ${markers.length} legacy markers`);
        }
    } catch (e) {
        console.error("Marker cleanup error:", e);
    }
}

