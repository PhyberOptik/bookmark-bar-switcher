#!/usr/bin/env python3
"""
Extract bookmarks from Chrome's Bookmarks.bak and save as JSON
for the extension's recovery script to import.
"""
import json
import os

BACKUP_PATH = os.path.expanduser(
    "~/Library/Application Support/Google/Chrome/Default/Bookmarks.bak"
)
OUTPUT_PATH = os.path.join(os.path.dirname(__file__), "recovery_data.json")

def extract_children(node):
    """Recursively extract bookmark data from a node."""
    results = []
    for child in node.get("children", []):
        entry = {"title": child.get("name", ""), "type": child.get("type", "")}
        if child.get("type") == "url":
            entry["url"] = child.get("url", "")
        elif child.get("type") == "folder":
            entry["children"] = extract_children(child)
        results.append(entry)
    return results

def main():
    with open(BACKUP_PATH, "r") as f:
        data = json.load(f)

    # Navigate to _BookmarkSwitcher_Storage > Develop Bar
    other = data["roots"]["other"]
    storage = None
    for child in other.get("children", []):
        if child.get("name") == "_BookmarkSwitcher_Storage":
            storage = child
            break

    if not storage:
        print("ERROR: _BookmarkSwitcher_Storage not found in backup!")
        return

    develop_bar = None
    for child in storage.get("children", []):
        if child.get("name") == "Develop Bar":
            develop_bar = child
            break

    if not develop_bar:
        print("ERROR: Develop Bar folder not found in backup!")
        return

    bookmarks = extract_children(develop_bar)
    
    # Also grab the bookmark bar contents from backup
    bar = data["roots"]["bookmark_bar"]
    bar_bookmarks = extract_children(bar)

    output = {
        "develop_bar_bookmarks": bookmarks,
        "bookmark_bar_bookmarks": bar_bookmarks,
        "source": "Bookmarks.bak",
        "extracted_at": BACKUP_PATH,
        "develop_bar_count": len(bookmarks),
        "bookmark_bar_count": len(bar_bookmarks),
    }

    with open(OUTPUT_PATH, "w") as f:
        json.dump(output, f, indent=2)

    print(f"✅ Extracted {len(bookmarks)} items from Develop Bar")
    print(f"✅ Extracted {len(bar_bookmarks)} items from Bookmark Bar")
    print(f"✅ Saved to {OUTPUT_PATH}")

if __name__ == "__main__":
    main()
