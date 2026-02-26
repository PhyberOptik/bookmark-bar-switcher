// bookmark_manager.js — Bookmark Bar Switcher Core Logic
// Desc: Core bar management, backup/restore, golden snapshot safety net.
//       Indicator bookmark uses hosted favicon page (GitHub Pages) with emoji fallback.
// Date: 2026-02-26

class BookmarkManager {
    // Constants
    static STORAGE_ROOT = "_BookmarkSwitcher_Storage";
    static BAR_ID = "1";       // Chrome's Bookmark Bar
    static OTHER_ID = "2";     // Chrome's Other Bookmarks
    static DEFAULT_NAME = "Default";
    static INDICATOR_PAGE = 'indicator.html';
    // Default GitHub Pages URL for hosted favicon page
    static DEFAULT_FAVICON_URL = 'https://phyberoptik.github.io/bookmark-bar-indicator/';
    static DEFAULT_COLORS = [
        '#4285f4', '#ea4335', '#fbbc04', '#34a853',
        '#ff6d01', '#46bdc6', '#7b1fa2', '#c2185b'
    ];
    static COLOR_EMOJIS = [
        { hex: '#4285f4', emoji: '🔵' },
        { hex: '#ea4335', emoji: '🔴' },
        { hex: '#fbbc04', emoji: '🟡' },
        { hex: '#34a853', emoji: '🟢' },
        { hex: '#ff6d01', emoji: '🟠' },
        { hex: '#46bdc6', emoji: '🔵' },
        { hex: '#7b1fa2', emoji: '🟣' },
        { hex: '#c2185b', emoji: '🔴' },
    ];

    constructor() {
        this.storageFolderId = null;
    }

    // ─── Initialization ────────────────────────────────────────────

    async init() {
        // Find or create the hidden storage root in "Other Bookmarks"
        const children = await chrome.bookmarks.getChildren(BookmarkManager.OTHER_ID);
        const existing = children.find(n => n.title === BookmarkManager.STORAGE_ROOT);

        if (existing) {
            this.storageFolderId = existing.id;
        } else {
            const folder = await chrome.bookmarks.create({
                parentId: BookmarkManager.OTHER_ID,
                title: BookmarkManager.STORAGE_ROOT
            });
            this.storageFolderId = folder.id;
        }

        // Safety: Ensure "Default" has a snapshot on first run
        await this._ensureDefaultSnapshot();

        // Safety: Ensure golden snapshot exists
        await this._ensureGoldenSnapshot();
    }

    async _ensureDefaultSnapshot() {
        const children = await chrome.bookmarks.getChildren(this.storageFolderId);
        const defaultFolder = children.find(c => c.title === BookmarkManager.DEFAULT_NAME);

        if (!defaultFolder) {
            // First run ever — snapshot current bar as Default backup
            const snapshot = await chrome.bookmarks.create({
                parentId: this.storageFolderId,
                title: BookmarkManager.DEFAULT_NAME
            });
            await this._copyAllChildren(BookmarkManager.BAR_ID, snapshot.id);
            console.log("BookmarkSwitcher: Created initial Default snapshot");
        }

        // Ensure Default always has a color assigned
        const colors = await this.getBarColors();
        if (!colors[BookmarkManager.DEFAULT_NAME]) {
            colors[BookmarkManager.DEFAULT_NAME] = '#4285f4';
            await this.setBarColor(BookmarkManager.DEFAULT_NAME, '#4285f4');
        }
    }

    // ─── Active Bar State ──────────────────────────────────────────

    async getActiveBarName() {
        // 1. Check session storage (fastest, survives SW restart)
        try {
            const session = await chrome.storage.session.get(['activeBar']);
            if (session.activeBar) return session.activeBar;
        } catch (_) { /* session storage not available */ }

        // 2. Check local storage (persists across restarts)
        const local = await chrome.storage.local.get(['activeBar']);
        if (local.activeBar) {
            // Self-heal session storage
            try { await chrome.storage.session.set({ activeBar: local.activeBar }); } catch (_) {}
            return local.activeBar;
        }

        return BookmarkManager.DEFAULT_NAME;
    }

    async setActiveBarName(name) {
        await chrome.storage.local.set({ activeBar: name });
        try { await chrome.storage.session.set({ activeBar: name }); } catch (_) {}
    }

    // ─── Bar CRUD ──────────────────────────────────────────────────

    async getAvailableBars() {
        if (!this.storageFolderId) await this.init();
        const subfolders = await chrome.bookmarks.getChildren(this.storageFolderId);
        return subfolders.map(f => f.title);
    }

    async getBarBookmarkCount(barName) {
        const activeBarName = await this.getActiveBarName();
        if (barName === activeBarName) {
            const children = await chrome.bookmarks.getChildren(BookmarkManager.BAR_ID);
            // Exclude the indicator bookmark from count
            return children.filter(c => !this._isIndicator(c)).length;
        }
        if (!this.storageFolderId) await this.init();
        const storageChildren = await chrome.bookmarks.getChildren(this.storageFolderId);
        const folder = storageChildren.find(c => c.title === barName);
        if (!folder) return 0;
        const children = await chrome.bookmarks.getChildren(folder.id);
        return children.length;
    }

    async createBar(name, shouldCopy = false, color = '#4285f4') {
        if (!this.storageFolderId) await this.init();

        const children = await chrome.bookmarks.getChildren(this.storageFolderId);
        if (children.find(c => c.title === name)) {
            throw new Error(`Bar "${name}" already exists.`);
        }

        const newFolder = await chrome.bookmarks.create({
            parentId: this.storageFolderId,
            title: name
        });

        if (color) await this.setBarColor(name, color);

        if (shouldCopy) {
            await this._copyAllChildren(BookmarkManager.BAR_ID, newFolder.id);
        }
    }

    async deleteBar(name) {
        if (!this.storageFolderId) await this.init();
        const currentName = await this.getActiveBarName();
        if (name === currentName) {
            throw new Error("Cannot delete the active bar.");
        }

        // Auto-backup before destructive operation
        await this.createBackup();

        const children = await chrome.bookmarks.getChildren(this.storageFolderId);
        const target = children.find(c => c.title === name);
        if (target) {
            await chrome.bookmarks.removeTree(target.id);
        }

        // Clean up color
        const colors = await this.getBarColors();
        if (colors[name]) {
            delete colors[name];
            await chrome.storage.local.set({ barColors: colors });
        }
    }

    async renameBar(oldName, newName) {
        if (!this.storageFolderId) await this.init();
        if (oldName === newName) return;

        // Uniqueness check
        const bars = await this.getAvailableBars();
        const activeBar = await this.getActiveBarName();

        if (bars.includes(newName) || (activeBar === newName && oldName !== activeBar)) {
            throw new Error(`Bar "${newName}" already exists.`);
        }

        // Migrate color
        const colors = await this.getBarColors();
        if (colors[oldName]) {
            colors[newName] = colors[oldName];
            delete colors[oldName];
            await chrome.storage.local.set({ barColors: colors });
        }

        if (activeBar === oldName) {
            // Renaming the active bar — just update state
            await this.setActiveBarName(newName);
        } else {
            // Renaming a stored folder
            const children = await chrome.bookmarks.getChildren(this.storageFolderId);
            const folder = children.find(c => c.title === oldName);
            if (folder) {
                await chrome.bookmarks.update(folder.id, { title: newName });
            } else {
                throw new Error(`Bar "${oldName}" not found.`);
            }
        }
    }

    // ─── Switching ─────────────────────────────────────────────────

    async switchToBar(targetName) {
        if (!this.storageFolderId) await this.init();
        const currentName = await this.getActiveBarName();

        if (currentName === targetName) {
            console.log("Already on this bar");
            return;
        }

        // Auto-backup before switching
        await this.createBackup();

        console.log(`Switching: ${currentName} → ${targetName}`);

        const storageChildren = await chrome.bookmarks.getChildren(this.storageFolderId);
        const targetFolder = storageChildren.find(c => c.title === targetName);

        if (!targetFolder && targetName !== BookmarkManager.DEFAULT_NAME) {
            throw new Error(`Target bar "${targetName}" not found.`);
        }

        // --- Remove indicator before evacuating ---
        await this.removeBarIndicator();

        // --- Evacuate current bar to storage ---
        let currentFolder = storageChildren.find(c => c.title === currentName);
        if (!currentFolder) {
            currentFolder = await chrome.bookmarks.create({
                parentId: this.storageFolderId,
                title: currentName
            });
        } else {
            const staleChildren = await chrome.bookmarks.getChildren(currentFolder.id);
            for (const child of staleChildren) {
                try { await chrome.bookmarks.removeTree(child.id); } catch (_) {}
            }
        }

        try {
            await this._moveAllChildren(BookmarkManager.BAR_ID, currentFolder.id);
        } catch (err) {
            console.error("Error evacuating bar:", err);
            // Attempt to restore from what we have
            throw new Error(`Switch failed during evacuation: ${err.message}`);
        }

        // --- Load target bar ---
        try {
            if (targetFolder) {
                await this._moveAllChildren(targetFolder.id, BookmarkManager.BAR_ID);
            }
            // If no targetFolder (e.g. empty Default), bar stays empty — that's fine
        } catch (err) {
            console.error("Error loading target bar:", err);
            // Emergency: try to put bookmarks back
            try {
                await this._moveAllChildren(currentFolder.id, BookmarkManager.BAR_ID);
            } catch (_) {}
            throw new Error(`Switch failed during load: ${err.message}`);
        }

        await this.setActiveBarName(targetName);
        await this.updateBarIndicator(targetName);
    }

    // ─── Integrity ─────────────────────────────────────────────────

    async verifyIntegrity() {
        if (!this.storageFolderId) await this.init();

        const activeBarName = await this.getActiveBarName();
        const barChildren = await chrome.bookmarks.getChildren(BookmarkManager.BAR_ID);

        if (barChildren.length === 0) {
            // Bar is empty — try to restore from storage
            const storageChildren = await chrome.bookmarks.getChildren(this.storageFolderId);
            const activeFolder = storageChildren.find(c => c.title === activeBarName);

            if (activeFolder) {
                const stored = await chrome.bookmarks.getChildren(activeFolder.id);
                if (stored.length > 0) {
                    console.warn(`Integrity: Bar empty but "${activeBarName}" has ${stored.length} stored items. Restoring...`);
                    await this._moveAllChildren(activeFolder.id, BookmarkManager.BAR_ID);
                    return { repaired: true, barName: activeBarName, itemsRestored: stored.length };
                }
            }
        }

        return { repaired: false };
    }

    // ─── Backup & Restore ──────────────────────────────────────────

    static MAX_BACKUPS = 10;

    /**
     * Creates a rolling backup. Includes pre-backup validation to prevent
     * corrupted/empty state from overwriting good backups.
     */
    async createBackup() {
        if (!this.storageFolderId) await this.init();

        const activeBarName = await this.getActiveBarName();
        const bars = {};

        // Snapshot the live bookmark bar
        bars[activeBarName] = await this._serializeChildren(BookmarkManager.BAR_ID);

        // Snapshot all stored bars
        const storageFolders = await chrome.bookmarks.getChildren(this.storageFolderId);
        for (const folder of storageFolders) {
            if (folder.title !== activeBarName) {
                bars[folder.title] = await this._serializeChildren(folder.id);
            }
        }

        // --- Pre-backup validation: detect suspicious count drops ---
        const newTotal = Object.values(bars).reduce((sum, items) => sum + items.length, 0);
        const data = await chrome.storage.local.get(['_backups']);
        const backups = data._backups || [];

        if (backups.length > 0) {
            const lastBackup = backups[0];
            const lastTotal = Object.values(lastBackup.bars).reduce((sum, items) => sum + items.length, 0);

            if (lastTotal > 10 && newTotal < lastTotal * 0.5) {
                console.warn(`⚠️ Backup SKIPPED: total count dropped ${lastTotal} → ${newTotal} (>50% loss). Possible corruption.`);
                return null;
            }
        }

        const colors = await this.getBarColors();
        const backup = {
            id: `backup_${Date.now()}`,
            timestamp: Date.now(),
            activeBar: activeBarName,
            bars,
            colors
        };

        // Add new backup, enforce rolling window with time-based retention
        backups.unshift(backup);
        this._pruneBackups(backups);

        await chrome.storage.local.set({ _backups: backups });
        console.log(`Backup created: ${backup.id} — ${Object.keys(bars).length} bars, ${newTotal} total items`);
        return backup;
    }

    /**
     * Prune backups: keep MAX_BACKUPS but always retain at least one backup
     * older than 24 hours (prevents rapid overwrite cycles from destroying
     * all history within minutes).
     */
    _pruneBackups(backups) {
        if (backups.length <= BookmarkManager.MAX_BACKUPS) return;

        const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
        const hasOldBackup = backups.slice(0, BookmarkManager.MAX_BACKUPS)
            .some(b => b.timestamp < oneDayAgo);

        if (hasOldBackup) {
            // Normal prune — we already have an old one in the kept set
            while (backups.length > BookmarkManager.MAX_BACKUPS) {
                backups.pop();
            }
        } else {
            // Find the oldest backup and keep it as an extra slot
            const oldestIdx = backups.length - 1;
            while (backups.length > BookmarkManager.MAX_BACKUPS + 1) {
                backups.splice(backups.length - 2, 1); // Remove second-to-last, keep oldest
            }
        }
    }

    async getBackups() {
        const data = await chrome.storage.local.get(['_backups']);
        return (data._backups || []).map(b => ({
            id: b.id,
            timestamp: b.timestamp,
            activeBar: b.activeBar,
            barNames: Object.keys(b.bars),
            barCounts: Object.fromEntries(
                Object.entries(b.bars).map(([name, items]) => [name, items.length])
            ),
            barColors: b.colors || {}
        }));
    }

    async restoreFromBackup(backupId, barName = null) {
        if (!this.storageFolderId) await this.init();

        const data = await chrome.storage.local.get(['_backups']);
        const backups = data._backups || [];
        const backup = backups.find(b => b.id === backupId);
        if (!backup) throw new Error('Backup not found.');

        if (barName) {
            // --- Restore a single bar ---
            const barData = backup.bars[barName];
            if (!barData) throw new Error(`Bar "${barName}" not found in backup.`);

            const activeBarName = await this.getActiveBarName();

            if (barName === activeBarName) {
                // Restoring the active bar — clear live bar, recreate from backup
                await this.removeBarIndicator();
                const children = await chrome.bookmarks.getChildren(BookmarkManager.BAR_ID);
                for (const child of children) {
                    try { await chrome.bookmarks.removeTree(child.id); } catch (_) {}
                }
                await this._deserializeChildren(barData, BookmarkManager.BAR_ID);
                await this.updateBarIndicator(activeBarName);
            } else {
                // Restoring a stored bar — find/create folder, clear it, rebuild
                const storageFolders = await chrome.bookmarks.getChildren(this.storageFolderId);
                let folder = storageFolders.find(c => c.title === barName);
                if (!folder) {
                    folder = await chrome.bookmarks.create({
                        parentId: this.storageFolderId,
                        title: barName
                    });
                } else {
                    const existing = await chrome.bookmarks.getChildren(folder.id);
                    for (const child of existing) {
                        try { await chrome.bookmarks.removeTree(child.id); } catch (_) {}
                    }
                }
                await this._deserializeChildren(barData, folder.id);
            }

            // Restore color if available
            if (backup.colors && backup.colors[barName]) {
                await this.setBarColor(barName, backup.colors[barName]);
            }

            console.log(`Restored bar "${barName}" from backup ${backupId}`);
        } else {
            // --- Full restore ---
            await this.removeBarIndicator();

            // Clear the live bookmark bar
            const barChildren = await chrome.bookmarks.getChildren(BookmarkManager.BAR_ID);
            for (const child of barChildren) {
                try { await chrome.bookmarks.removeTree(child.id); } catch (_) {}
            }

            // Clear all storage folders
            const storageFolders = await chrome.bookmarks.getChildren(this.storageFolderId);
            for (const folder of storageFolders) {
                try { await chrome.bookmarks.removeTree(folder.id); } catch (_) {}
            }

            // Rebuild all bars from backup
            for (const [name, items] of Object.entries(backup.bars)) {
                if (name === backup.activeBar) {
                    // Active bar goes to the live bookmark bar
                    await this._deserializeChildren(items, BookmarkManager.BAR_ID);
                } else {
                    // Other bars go to storage folders
                    const folder = await chrome.bookmarks.create({
                        parentId: this.storageFolderId,
                        title: name
                    });
                    await this._deserializeChildren(items, folder.id);
                }
            }

            // Restore active bar state and colors
            await this.setActiveBarName(backup.activeBar);
            if (backup.colors) {
                await chrome.storage.local.set({ barColors: backup.colors });
            }
            await this.updateBarIndicator(backup.activeBar);
            await this.updateBadge(backup.activeBar);

            console.log(`Full restore from ${backupId}: ${Object.keys(backup.bars).length} bars`);
        }
    }

    exportBackupJSON() {
        return chrome.storage.local.get(['_backups']).then(data => {
            return JSON.stringify(data._backups || [], null, 2);
        });
    }

    async importBackupJSON(jsonString) {
        const imported = JSON.parse(jsonString);
        if (!Array.isArray(imported)) throw new Error('Invalid backup format.');

        // Validate structure
        for (const b of imported) {
            if (!b.id || !b.timestamp || !b.bars) throw new Error('Invalid backup entry.');
        }

        // Merge with existing backups, deduplicate by id
        const data = await chrome.storage.local.get(['_backups']);
        const existing = data._backups || [];
        const ids = new Set(existing.map(b => b.id));
        for (const b of imported) {
            if (!ids.has(b.id)) {
                existing.push(b);
                ids.add(b.id);
            }
        }

        // Sort by newest first, keep max
        existing.sort((a, b) => b.timestamp - a.timestamp);
        while (existing.length > BookmarkManager.MAX_BACKUPS + 2) {
            existing.pop();
        }

        await chrome.storage.local.set({ _backups: existing });
        return existing.length;
    }

    // ─── Golden Snapshot (Safety Net) ──────────────────────────────

    /**
     * Creates a golden snapshot — a frozen, high-confidence backup.
     * Only auto-creates if no golden snapshot exists (first run).
     * Can be manually refreshed or auto-refreshed weekly if counts are stable.
     */
    async createGoldenSnapshot(force = false) {
        if (!this.storageFolderId) await this.init();

        const existing = await this.getGoldenSnapshot();
        if (existing && !force) {
            console.log('Golden snapshot already exists, skipping.');
            return existing;
        }

        const activeBarName = await this.getActiveBarName();
        const bars = {};

        bars[activeBarName] = await this._serializeChildren(BookmarkManager.BAR_ID);
        const storageFolders = await chrome.bookmarks.getChildren(this.storageFolderId);
        for (const folder of storageFolders) {
            if (folder.title !== activeBarName) {
                bars[folder.title] = await this._serializeChildren(folder.id);
            }
        }

        const colors = await this.getBarColors();
        const totalCount = Object.values(bars).reduce((sum, items) => sum + items.length, 0);

        // Count-stability gate: don't overwrite a healthier golden snapshot
        if (existing && !force) {
            const existingTotal = Object.values(existing.bars).reduce((sum, items) => sum + items.length, 0);
            if (totalCount < existingTotal * 0.8) {
                console.warn(`⚠️ Golden snapshot NOT updated: count dropped ${existingTotal} → ${totalCount}`);
                return existing;
            }
        }

        const snapshot = {
            id: `golden_${Date.now()}`,
            timestamp: Date.now(),
            activeBar: activeBarName,
            bars,
            colors,
            totalCount
        };

        await chrome.storage.local.set({ _goldenSnapshot: snapshot });
        console.log(`✅ Golden snapshot saved: ${Object.keys(bars).length} bars, ${totalCount} total items`);

        return snapshot;
    }

    /**
     * Returns the stored golden snapshot, or null if none exists.
     */
    async getGoldenSnapshot() {
        const data = await chrome.storage.local.get(['_goldenSnapshot']);
        return data._goldenSnapshot || null;
    }

    /**
     * Restores all bars from the golden snapshot.
     */
    async restoreFromGoldenSnapshot() {
        const snapshot = await this.getGoldenSnapshot();
        if (!snapshot) throw new Error('No golden snapshot found.');

        // Reuse the existing full-restore logic
        // We temporarily inject the golden snapshot as a backup entry
        const data = await chrome.storage.local.get(['_backups']);
        const backups = data._backups || [];
        backups.unshift(snapshot);
        await chrome.storage.local.set({ _backups: backups });

        await this.restoreFromBackup(snapshot.id);
        console.log(`✅ Restored from golden snapshot ${snapshot.id}`);
    }

    /**
     * Checks if the golden snapshot should auto-refresh based on configurable interval.
     * Called from background.js onStartup.
     * Returns a status object: { action, reason, snapshot? }
     *  - action: 'created' | 'refreshed' | 'gate_blocked' | 'not_due'
     */
    async maybeRefreshGoldenSnapshot() {
        const snapshot = await this.getGoldenSnapshot();
        if (!snapshot) {
            // No golden snapshot exists — create one
            const newSnap = await this.createGoldenSnapshot();
            return { action: 'created', reason: 'First golden snapshot', snapshot: newSnap };
        }

        // Read configurable interval (default: weekly)
        const { goldenSnapshotInterval } = await chrome.storage.local.get('goldenSnapshotInterval');
        const interval = goldenSnapshotInterval || 'weekly';
        const intervalMs = {
            daily: 1 * 24 * 60 * 60 * 1000,
            weekly: 7 * 24 * 60 * 60 * 1000,
            monthly: 30 * 24 * 60 * 60 * 1000
        }[interval] || (7 * 24 * 60 * 60 * 1000);

        const age = Date.now() - snapshot.timestamp;
        if (age < intervalMs) {
            return { action: 'not_due', reason: `Only ${Math.floor(age / (24*60*60*1000))} days old (interval: ${interval})` };
        }

        console.log(`Golden snapshot is ${Math.floor(age / (24*60*60*1000))} days old (interval: ${interval}), attempting refresh...`);

        // Check count-stability before refreshing
        if (!this.storageFolderId) await this.init();
        const activeBarName = await this.getActiveBarName();
        const bars = {};
        bars[activeBarName] = await this._serializeChildren(BookmarkManager.BAR_ID);
        const storageFolders = await chrome.bookmarks.getChildren(this.storageFolderId);
        for (const folder of storageFolders) {
            if (folder.title !== activeBarName) {
                bars[folder.title] = await this._serializeChildren(folder.id);
            }
        }
        const currentTotal = Object.values(bars).reduce((sum, items) => sum + items.length, 0);
        const existingTotal = snapshot.totalCount || Object.values(snapshot.bars).reduce((sum, items) => sum + items.length, 0);

        if (currentTotal < existingTotal * 0.8) {
            console.warn(`⚠️ Golden snapshot refresh BLOCKED: count dropped ${existingTotal} → ${currentTotal}`);
            return {
                action: 'gate_blocked',
                reason: `Count dropped ${existingTotal} → ${currentTotal} (>${Math.round((1 - currentTotal/existingTotal) * 100)}% loss)`,
                snapshot
            };
        }

        const newSnap = await this.createGoldenSnapshot(true);
        return { action: 'refreshed', reason: `Auto-refreshed (was ${Math.floor(age / (24*60*60*1000))} days old)`, snapshot: newSnap };
    }

    /**
     * Ensures a golden snapshot exists on first init.
     */
    async _ensureGoldenSnapshot() {
        const existing = await this.getGoldenSnapshot();
        if (!existing) {
            await this.createGoldenSnapshot();
        }
    }

    // ─── Serialize/Deserialize Helpers ─────────────────────────────

    async _serializeChildren(parentId) {
        const children = await chrome.bookmarks.getChildren(parentId);
        const results = [];
        for (const child of children) {
            if (this._isIndicator(child)) continue;
            if (child.url) {
                results.push({ t: child.title, u: child.url });
            } else {
                const subItems = await this._serializeChildren(child.id);
                results.push({ t: child.title, f: subItems });
            }
        }
        return results;
    }

    async _deserializeChildren(items, parentId) {
        for (const item of items) {
            if (item.u) {
                await chrome.bookmarks.create({
                    parentId,
                    title: item.t,
                    url: item.u
                });
            } else if (item.f) {
                const folder = await chrome.bookmarks.create({
                    parentId,
                    title: item.t
                });
                await this._deserializeChildren(item.f, folder.id);
            }
        }
    }

    // ─── Colors ────────────────────────────────────────────────────

    async getBarColors() {
        const result = await chrome.storage.local.get(['barColors']);
        return result.barColors || {};
    }

    async setBarColor(name, color) {
        const colors = await this.getBarColors();
        colors[name] = color;
        await chrome.storage.local.set({ barColors: colors });
    }

    // ─── Bar Indicator Bookmark ─────────────────────────────────────

    _isIndicator(node) {
        if (!node.url) return false;
        return node.url.includes('indicator.html?bar=') ||
               node.url.startsWith('https://bookmark-bar-switcher.indicator/') ||
               node.url.includes('marker.html?bar=') ||
               node.url.includes('bookmark-switcher-state') ||
               node.url.includes("javascript:void('bbs-indicator')") ||
               node.url.includes('bbs-indicator') ||
               node.url.startsWith(BookmarkManager.DEFAULT_FAVICON_URL);
    }

    _getEmojiForColor(hex) {
        if (!hex) return '●';
        const match = BookmarkManager.COLOR_EMOJIS.find(e => e.hex === hex);
        return match ? match.emoji : '●';
    }

    async updateBarIndicator(name) {
        // Remove any existing indicator first
        await this.removeBarIndicator();

        const colors = await this.getBarColors();
        const rawColor = colors[name] || '#4285f4';
        const colorHex = rawColor.replace('#', '');

        // Check if custom icons are enabled (default: ON)
        const { useCustomIcons } = await chrome.storage.local.get('useCustomIcons');
        const customIcons = useCustomIcons !== false;

        let indicatorUrl;
        let title;
        if (customIcons) {
            indicatorUrl = `${BookmarkManager.DEFAULT_FAVICON_URL}?color=${colorHex}&bar=${encodeURIComponent(name)}`;
            title = name;
        } else {
            indicatorUrl = "javascript:void('bbs-indicator')";
            title = `${this._getEmojiForColor(rawColor)} ${name}`;
        }

        await chrome.bookmarks.create({
            parentId: BookmarkManager.BAR_ID,
            index: 0,
            title: title,
            url: indicatorUrl
        });

        // Seed Chrome's favicon cache if using hosted URL
        if (customIcons) {
            this.seedIndicatorFavicon(indicatorUrl);
        }
    }

    async removeBarIndicator() {
        const children = await chrome.bookmarks.getChildren(BookmarkManager.BAR_ID);
        for (const child of children) {
            if (this._isIndicator(child)) {
                try { await chrome.bookmarks.remove(child.id); } catch (_) {}
            }
        }
    }

    /**
     * Seeds Chrome's favicon cache by briefly opening the indicator page
     * in a hidden background tab. Chrome caches favicons for https:// URLs
     * after visiting the page. Fire-and-forget — failures never break bar switches.
     */
    async seedIndicatorFavicon(indicatorUrl) {
        try {
            const tab = await chrome.tabs.create({
                url: indicatorUrl,
                active: false
            });
            console.log(`FaviconSeed: Opened tab ${tab.id}, waiting for render...`);

            // Wait for the page to load and Chrome to process the favicon
            await new Promise(resolve => setTimeout(resolve, 2000));

            await chrome.tabs.remove(tab.id);
            console.log('FaviconSeed: Tab closed, favicon cached ✓');
        } catch (e) {
            console.warn('FaviconSeed: Failed (non-fatal):', e.message);
        }
    }



    // ─── Badge ─────────────────────────────────────────────────────

    async updateBadge(name) {
        const colors = await this.getBarColors();
        const color = colors[name] || '#4285f4';
        const text = name.substring(0, 4).toUpperCase();

        try {
            await chrome.action.setBadgeText({ text });
            await chrome.action.setBadgeBackgroundColor({ color: '#000000' });
            await chrome.action.setBadgeTextColor({ color });
        } catch (e) {
            console.error("Badge error:", e);
        }
    }

    // ─── Dynamic Icon ──────────────────────────────────────────────

    async updateIcon(color) {
        if (!color) {
            const colors = await this.getBarColors();
            const name = await this.getActiveBarName();
            color = colors[name] || '#4285f4';
        }

        // Parse hex color
        const r = parseInt(color.substr(1, 2), 16);
        const g = parseInt(color.substr(3, 2), 16);
        const b = parseInt(color.substr(5, 2), 16);

        try {
            const imageData = {};

            for (const size of [16, 32]) {
                const data = new Uint8ClampedArray(size * size * 4);
                const radius = Math.round(size * 0.22);

                for (let y = 0; y < size; y++) {
                    for (let x = 0; x < size; x++) {
                        const i = (y * size + x) * 4;

                        // Rounded rect check
                        let inside = true;
                        if (x < radius && y < radius) {
                            inside = Math.hypot(x - radius, y - radius) <= radius;
                        } else if (x >= size - radius && y < radius) {
                            inside = Math.hypot(x - (size - radius - 1), y - radius) <= radius;
                        } else if (x < radius && y >= size - radius) {
                            inside = Math.hypot(x - radius, y - (size - radius - 1)) <= radius;
                        } else if (x >= size - radius && y >= size - radius) {
                            inside = Math.hypot(x - (size - radius - 1), y - (size - radius - 1)) <= radius;
                        }

                        if (inside) {
                            // Check if pixel is inside the bookmark silhouette (white overlay)
                            const nx = x / size;
                            const ny = y / size;
                            const inBookmark = (
                                nx >= 0.3 && nx <= 0.7 &&
                                ny >= 0.22 && (
                                    ny <= 0.62 ||
                                    (ny <= 0.72 && Math.abs(nx - 0.5) >= (ny - 0.62) * 2)
                                )
                            );

                            if (inBookmark) {
                                data[i] = 255; data[i + 1] = 255; data[i + 2] = 255; data[i + 3] = 220;
                            } else {
                                data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
                            }
                        }
                        // else: transparent (alpha stays 0)
                    }
                }

                imageData[size] = new ImageData(data, size, size);
            }

            await chrome.action.setIcon({ imageData });
        } catch (e) {
            console.error("Dynamic icon error:", e);
        }
    }

    // ─── Bookmark Management ───────────────────────────────────────

    async deleteBookmarks(ids) {
        const promises = ids.map(id => chrome.bookmarks.removeTree(id));
        await Promise.all(promises);
    }

    // ─── Private Helpers ───────────────────────────────────────────

    async _moveAllChildren(sourceId, destId) {
        const children = await chrome.bookmarks.getChildren(sourceId);
        for (const child of children) {
            // Skip indicator bookmarks during moves
            if (this._isIndicator(child)) continue;
            await chrome.bookmarks.move(child.id, { parentId: destId });
        }
    }

    async _copyAllChildren(sourceId, destId) {
        const children = await chrome.bookmarks.getChildren(sourceId);
        for (const child of children) {
            // Skip all indicator/marker types
            if (this._isIndicator(child)) continue;

            if (child.url) {
                await chrome.bookmarks.create({
                    parentId: destId,
                    title: child.title,
                    url: child.url
                });
            } else {
                const newFolder = await chrome.bookmarks.create({
                    parentId: destId,
                    title: child.title
                });
                await this._copyAllChildren(child.id, newFolder.id);
            }
        }
    }
}
