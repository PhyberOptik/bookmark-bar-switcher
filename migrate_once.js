// migrate_once.js — ONE-TIME migration script
// Delete this file after it runs successfully.

async function runOneTimeMigration() {
    // Guard: only run once ever
    const { migrationV2Done } = await chrome.storage.local.get('migrationV2Done');
    if (migrationV2Done) {
        console.log("Migration: Already completed, skipping.");
        return;
    }

    console.log("Migration: Starting one-time bookmark sort...");

    const manager = new BookmarkManager();
    await manager.init();

    // Patterns to KEEP in Developer bar
    const keepPatterns = [
        (title) => title === "My Projects",
        (title) => title.startsWith("DEV -") || title.startsWith("DEV -"),
        (title) => title.startsWith("PROD -") || title.startsWith("PROD -"),
        (title) => title.startsWith("Canon"),
    ];

    function shouldKeepInDeveloper(title) {
        return keepPatterns.some(fn => fn(title));
    }

    // Get all bookmarks currently on the live bar
    const barChildren = await chrome.bookmarks.getChildren(BookmarkManager.BAR_ID);
    console.log(`Migration: Found ${barChildren.length} items on bar`);

    // Find or create the "Default" folder in storage
    const storageChildren = await chrome.bookmarks.getChildren(manager.storageFolderId);
    let defaultFolder = storageChildren.find(c => c.title === "Default");
    if (!defaultFolder) {
        defaultFolder = await chrome.bookmarks.create({
            parentId: manager.storageFolderId,
            title: "Default"
        });
        console.log("Migration: Created Default storage folder");
    }

    let movedCount = 0;
    let keptCount = 0;

    for (const child of barChildren) {
        if (shouldKeepInDeveloper(child.title)) {
            console.log(`  KEEP: "${child.title}"`);
            keptCount++;
        } else {
            console.log(`  MOVE → Default: "${child.title}"`);
            await chrome.bookmarks.move(child.id, { parentId: defaultFolder.id });
            movedCount++;
        }
    }

    // Mark as done
    await chrome.storage.local.set({ migrationV2Done: true });

    console.log(`Migration COMPLETE: Moved ${movedCount} to Default, kept ${keptCount} in Developer.`);
}

// Run immediately
runOneTimeMigration().catch(err => console.error("Migration FAILED:", err));
