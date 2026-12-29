export const SAVED_LIBRARY_KEY =
  "the-fiona-gambit-saved-library-v1";

export function readSavedItems() {
  try {
    const stored = localStorage.getItem(SAVED_LIBRARY_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to read Saved Library:", error);
    return [];
  }
}

export function saveLibraryItem({
  type,
  content,
  name,
  tags = [],
}) {
  if (!["position", "game"].includes(type)) {
    throw new Error("Invalid library item type.");
  }

  if (typeof content !== "string" || !content.trim()) {
    throw new Error("There is no valid content to save.");
  }

  const cleanedName = name.trim();

  if (!cleanedName) {
    throw new Error("Please enter a name.");
  }

  const items = readSavedItems();

  const item = {
    id:
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    type,
    name: cleanedName,
    content,
    tags: [...new Set(
      tags
        .map((tag) => String(tag).trim())
        .filter(Boolean)
    )],
    createdAt: new Date().toISOString(),
  };

  items.unshift(item);

  try {
    localStorage.setItem(
      SAVED_LIBRARY_KEY,
      JSON.stringify(items)
    );
  } catch (error) {
    console.error("Unable to save library item:", error);
    throw new Error(
      "The item could not be saved. Your browser storage may be full."
    );
  }

  return item;
}