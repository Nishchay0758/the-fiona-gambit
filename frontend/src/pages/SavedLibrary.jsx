import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bookmark,
  ChessKnight,
  FileText,
  ArrowUpRight,
  Pencil,
  Trash2,
  FolderOpen,
} from "lucide-react";

import "./SavedLibrary.css";

// Shared storage key for saved positions and games.
export const SAVED_LIBRARY_KEY =
  "the-fiona-gambit-saved-library-v1";

function readSavedItems() {
  try {
    const stored = localStorage.getItem(SAVED_LIBRARY_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to read Saved Library:", error);
    return [];
  }
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Date unavailable";
  }

  return parsed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function SavedLibrary() {
  const navigate = useNavigate();

  const [items, setItems] = useState(readSavedItems);
  const [activeTab, setActiveTab] = useState("all");

  // Persist changes to the Saved Library.
  useEffect(() => {
    try {
      localStorage.setItem(
        SAVED_LIBRARY_KEY,
        JSON.stringify(items)
      );
    } catch (error) {
      console.error("Unable to save library changes:", error);
    }
  }, [items]);

  const filteredItems = useMemo(() => {
    if (activeTab === "positions") {
      return items.filter((item) => item.type === "position");
    }

    if (activeTab === "games") {
      return items.filter((item) => item.type === "game");
    }

    return items;
  }, [items, activeTab]);

  function openItem(item) {
    if (item.type === "position") {
      navigate("/analysis", {
        state: {
          fen: item.content,
        },
      });

      return;
    }

    if (item.type === "game") {
      navigate("/study", {
        state: {
          importRequest: {
            type: "pgn",
            content: item.content,
          },
        },
      });
    }
  }

  function renameItem(item) {
    const newName = window.prompt(
      "Enter a new name for this saved item:",
      item.name
    );

    if (newName === null) return;

    const cleanedName = newName.trim();

    if (!cleanedName) {
      window.alert("Please enter a valid name.");
      return;
    }

    setItems((current) =>
      current.map((entry) =>
        entry.id === item.id
          ? { ...entry, name: cleanedName }
          : entry
      )
    );
  }

  function deleteItem(item) {
    const confirmed = window.confirm(
      `Delete "${item.name}" from your Saved Library?`
    );

    if (!confirmed) return;

    setItems((current) =>
      current.filter((entry) => entry.id !== item.id)
    );
  }

  return (
    <div className="page-content saved-library-page">
      <section className="saved-library-heading">
        <div>
          <span className="section-eyebrow">
            YOUR PERSONAL CHESS COLLECTION
          </span>

          <h1>Saved Library</h1>

          <p>
            Keep your important positions and games organised
            in one place.
          </p>
        </div>

        <div className="saved-library-total">
          <Bookmark size={19} />
          <div>
            <strong>{items.length}</strong>
            <span>SAVED ITEMS</span>
          </div>
        </div>
      </section>

      <section className="saved-library-content">
        <div className="saved-library-toolbar">
          <div>
            <span className="section-eyebrow">
              YOUR COLLECTION
            </span>

            <h2>Everything worth remembering</h2>
          </div>

          <div className="saved-library-tabs">
            <button
              type="button"
              className={activeTab === "all" ? "active" : ""}
              onClick={() => setActiveTab("all")}
            >
              All
            </button>

            <button
              type="button"
              className={
                activeTab === "positions" ? "active" : ""
              }
              onClick={() => setActiveTab("positions")}
            >
              Positions
            </button>

            <button
              type="button"
              className={
                activeTab === "games" ? "active" : ""
              }
              onClick={() => setActiveTab("games")}
            >
              Games
            </button>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="saved-library-empty">
            <div className="saved-library-empty-icon">
              {activeTab === "positions" ? (
                <ChessKnight size={32} />
              ) : activeTab === "games" ? (
                <FileText size={32} />
              ) : (
                <FolderOpen size={34} />
              )}
            </div>

            <h3>
              {activeTab === "positions"
                ? "No saved positions yet"
                : activeTab === "games"
                  ? "No saved games yet"
                  : "Your library is waiting"}
            </h3>

            <p>
              {activeTab === "positions"
                ? "Save interesting chess positions from Analysis Board to find them here."
                : activeTab === "games"
                  ? "Save important games from Game Study to keep them here."
                  : "Save only the positions and games that matter to you. Nothing is added automatically."}
            </p>

            <button
              type="button"
              className="saved-library-explore-button"
              onClick={() =>
                navigate(
                  activeTab === "games" ? "/study" : "/analysis"
                )
              }
            >
              Explore Chess Studio
              <ArrowUpRight size={16} />
            </button>
          </div>
        ) : (
          <div className="saved-library-grid">
            {filteredItems.map((item) => (
              <article
                className="saved-library-card"
                key={item.id}
              >
                <div className="saved-library-card-top">
                  <div className="saved-library-item-icon">
                    {item.type === "position" ? (
                      <ChessKnight size={21} />
                    ) : (
                      <FileText size={21} />
                    )}
                  </div>

                  <span className="saved-library-item-type">
                    {item.type === "position"
                      ? "SAVED POSITION"
                      : "SAVED GAME"}
                  </span>
                </div>

                <h3>{item.name || "Untitled item"}</h3>

                <span className="saved-library-date">
                  Added {formatDate(item.createdAt)}
                </span>

                {Array.isArray(item.tags) &&
                  item.tags.length > 0 && (
                    <div className="saved-library-tags">
                      {item.tags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                  )}

                <div className="saved-library-card-actions">
                  <button
                    type="button"
                    className="saved-library-open-button"
                    onClick={() => openItem(item)}
                  >
                    Open
                    <ArrowUpRight size={15} />
                  </button>

                  <button
                    type="button"
                    className="saved-library-icon-button"
                    onClick={() => renameItem(item)}
                    title="Rename"
                    aria-label={`Rename ${item.name}`}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    className="saved-library-icon-button delete"
                    onClick={() => deleteItem(item)}
                    title="Delete"
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}