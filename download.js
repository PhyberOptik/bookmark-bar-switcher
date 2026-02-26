// download.js — Golden Snapshot Export Handler
// Desc: Reads golden snapshot from storage, saves to disk via File System Access API.
//       Shows status for auto-refresh (created, refreshed, gate_blocked) or manual export.
// Date: 2026-02-26

const logEl = document.getElementById('log');
const statusEl = document.getElementById('statusText');
const saveBtn = document.getElementById('saveBtn');

function log(msg, type) {
    const span = document.createElement('span');
    span.className = type || '';
    span.textContent = msg + '\n';
    logEl.appendChild(span);
}

window.onerror = (msg, src, line, col) => {
    log(`ERROR: ${msg} at ${src}:${line}:${col}`, 'err');
    statusEl.textContent = '❌ Script error';
};

let snapshotJson = null;
let exportFilename = null;

(async () => {
    try {
        // Check if this was triggered by auto-refresh (status stored by background.js)
        const { _goldenExportStatus } = await chrome.storage.local.get('_goldenExportStatus');
        if (_goldenExportStatus) {
            await chrome.storage.local.remove('_goldenExportStatus');

            if (_goldenExportStatus.action === 'gate_blocked') {
                log('⚠️  AUTO-REFRESH BLOCKED', 'err');
                log(`Reason: ${_goldenExportStatus.reason}`, 'err');
                log('', '');
                log('Your bookmark counts have dropped significantly.', '');
                log('The existing golden snapshot was preserved to protect your data.', '');
                log('', '');
                log('If this is expected (you deleted bookmarks), click', '');
                log('"Update Now" in the popup to force a new snapshot.', '');
                statusEl.textContent = '⚠️ Refresh Blocked — Count Drop Detected';
                saveBtn.style.display = 'none';
                return;
            }

            // Action was 'created' or 'refreshed' — proceed to save
            log(`Auto-refresh: ${_goldenExportStatus.reason}`, 'ok');
        } else {
            log('Manual export requested', 'ok');
        }

        // Load the golden snapshot
        log('Reading golden snapshot from storage...');
        const data = await chrome.storage.local.get('_goldenSnapshot');
        const snapshot = data._goldenSnapshot;

        if (!snapshot) {
            log('No golden snapshot found in storage!', 'err');
            statusEl.textContent = '❌ No golden snapshot found';
            saveBtn.style.display = 'none';
            return;
        }

        const barCount = Object.keys(snapshot.bars).length;
        const itemCount = snapshot.totalCount || 0;
        const age = Math.floor((Date.now() - snapshot.timestamp) / (24 * 60 * 60 * 1000));
        log(`Snapshot: ${barCount} bars, ${itemCount} items, ${age} day(s) old ✓`, 'ok');

        snapshotJson = JSON.stringify(snapshot, null, 2);
        const date = new Date().toISOString().slice(0, 10);
        exportFilename = `BookmarkSwitcher_GoldenSnapshot_${date}.json`;

        statusEl.textContent = 'Ready to save';
        saveBtn.style.display = 'inline-block';
        log(`\nClick "Save to Disk" → ${exportFilename}`, 'ok');

    } catch (err) {
        log(`ERROR: ${err.message}`, 'err');
        log(`Stack: ${err.stack}`, 'err');
        statusEl.textContent = '❌ Failed';
    }
})();

// Save button — provides the required user gesture for showSaveFilePicker
saveBtn.addEventListener('click', async () => {
    if (!snapshotJson) return;

    try {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        const handle = await window.showSaveFilePicker({
            suggestedName: exportFilename,
            startIn: 'documents',
            types: [{
                description: 'JSON File',
                accept: { 'application/json': ['.json'] }
            }]
        });

        const writable = await handle.createWritable();
        await writable.write(snapshotJson);
        await writable.close();

        statusEl.textContent = '✅ Saved!';
        saveBtn.style.display = 'none';
        log(`\nFile saved as: ${handle.name} ✓`, 'ok');
        log('You can close this tab.', 'ok');

    } catch (err) {
        saveBtn.disabled = false;
        saveBtn.textContent = '💾 Save to Disk';
        if (err.name === 'AbortError') {
            log('Save cancelled.', '');
            statusEl.textContent = 'Ready to save';
        } else {
            log(`ERROR: ${err.message}`, 'err');
            statusEl.textContent = '❌ Save failed';
        }
    }
});
