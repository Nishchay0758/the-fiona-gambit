import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  X,
  Upload,
  RotateCcw,
  ImagePlus,
  Sun,
  Contrast,
} from "lucide-react";

import "./BackgroundStudio.css";

const DEFAULT_THEME = {
  background: "#12171C",
  panels: "#202830",
  accent: "#C4A46A",
  text: "#E8E5DC",
  success: "#547D65",

  imageSource: "none",
  imageUrl: "",

  brightness: 100,
  overlay: 45,
  positionX: 50,
};

const STORAGE_KEY = "the-fiona-gambit-background-studio-v1";
const DATABASE_NAME = "fiona-gambit-backgrounds";
const STORE_NAME = "assets";

const BackgroundContext = createContext(null);

/* --------------------------------------------------
   IndexedDB helpers
-------------------------------------------------- */

function openBackgroundDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("Your browser does not support image storage."));
      return;
    }

    const request = indexedDB.open(DATABASE_NAME, 1);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Could not open image storage."));
  });
}

async function saveUploadedImage(file) {
  const database = await openBackgroundDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).put(file, "background");

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(
        transaction.error || new Error("Could not save the uploaded image.")
      );
    };

    transaction.onabort = () => {
      database.close();
      reject(new Error("Image saving was cancelled."));
    };
  });
}

async function getUploadedImage() {
  const database = await openBackgroundDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get("background");

    let result = null;

    request.onsuccess = () => {
      result = request.result || null;
    };

    transaction.oncomplete = () => {
      database.close();
      resolve(result);
    };

    transaction.onerror = () => {
      database.close();
      reject(
        transaction.error || new Error("Could not load the saved image.")
      );
    };
  });
}

async function removeUploadedImage() {
  const database = await openBackgroundDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).delete("background");

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(
        transaction.error || new Error("Could not remove the saved image.")
      );
    };
  });
}

function hexToRgba(hex, alpha = 1) {
  const cleaned = hex.replace("#", "").trim();

  const normalized =
    cleaned.length === 3
      ? cleaned.split("").map((char) => char + char).join("")
      : cleaned;

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return hex;
  }

  const value = parseInt(normalized, 16);

  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

/* --------------------------------------------------
   Background Provider

   Stores settings, restores them after refresh,
   and applies the theme globally.
-------------------------------------------------- */

export function BackgroundProvider({ children }) {
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [studioOpen, setStudioOpen] = useState(false);
  const [uploadedImage, setUploadedImage] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [feedback, setFeedback] = useState("");

  // Restore previously saved settings.
  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem(STORAGE_KEY);

      if (savedSettings) {
        const parsedSettings = JSON.parse(savedSettings);

        setTheme({
          ...DEFAULT_THEME,
          ...parsedSettings,
        });
      }
    } catch (error) {
      console.error("Could not restore Background Studio settings:", error);
    }

    setHydrated(true);
  }, []);

  // Persist settings whenever they change.
  useEffect(() => {
    if (!hydrated) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
    } catch (error) {
      console.error("Could not save Background Studio settings:", error);
      setFeedback("Could not save settings in this browser.");
    }
  }, [theme, hydrated]);

  // Restore an uploaded image from IndexedDB.
  useEffect(() => {
    if (!hydrated || theme.imageSource !== "upload") {
      setUploadedImage("");
      return;
    }

    let cancelled = false;

    async function restoreImage() {
      try {
        const savedImage = await getUploadedImage();

        if (cancelled || !savedImage) return;

        const imageUrl = URL.createObjectURL(savedImage);
        setUploadedImage(imageUrl);
      } catch (error) {
        console.error("Could not restore uploaded background:", error);
        setFeedback("Could not restore the saved background image.");
      }
    }

    restoreImage();

    return () => {
      cancelled = true;
    };
  }, [hydrated, theme.imageSource]);

  // Release old temporary image URLs.
  useEffect(() => {
    return () => {
      if (uploadedImage.startsWith("blob:")) {
        URL.revokeObjectURL(uploadedImage);
      }
    };
  }, [uploadedImage]);

  const updateTheme = useCallback((changes) => {
    setTheme((previous) => ({
      ...previous,
      ...changes,
    }));
  }, []);

  // Apply the palette and background settings globally.
  const activeImage =
    theme.imageSource === "url"
      ? theme.imageUrl.trim()
      : theme.imageSource === "upload"
        ? uploadedImage
        : "";

  useEffect(() => {
  const root = document.documentElement;

  // Original solid background color.
  root.style.setProperty(
    "--studio-base-color",
    theme.background
  );

  // Translucent application surfaces.
  root.style.setProperty(
    "--bg-main",
    hexToRgba(theme.background, 0.42)
  );

  root.style.setProperty(
    "--bg-sidebar",
    hexToRgba(theme.panels, 0.78)
  );

  root.style.setProperty(
    "--bg-card",
    hexToRgba(theme.panels, 0.68)
  );

  root.style.setProperty(
    "--bg-hover",
    hexToRgba(theme.panels, 0.82)
  );

  // Shared glass surfaces.
  root.style.setProperty(
    "--studio-glass-panel",
    hexToRgba(theme.panels, 0.68)
  );

  root.style.setProperty(
    "--studio-glass-strong",
    hexToRgba(theme.panels, 0.80)
  );

  root.style.setProperty(
    "--studio-glass-sidebar",
    hexToRgba(theme.panels, 0.78)
  );

  // Interface colors.
  root.style.setProperty("--gold", theme.accent);
  root.style.setProperty("--gold-light", theme.accent);
  root.style.setProperty("--text-primary", theme.text);
  root.style.setProperty("--success", theme.success);

  // Background image.
  root.style.setProperty(
    "--studio-background-image",
    activeImage ? `url(${JSON.stringify(activeImage)})` : "none"
  );

  root.style.setProperty(
    "--studio-background-brightness",
    String(theme.brightness / 100)
  );

  root.style.setProperty(
    "--studio-background-overlay",
    String(activeImage ? theme.overlay / 100 : 0)
  );

  root.style.setProperty(
    "--studio-background-position",
    `${theme.positionX}% center`
  );
}, [theme, activeImage]);

  const handleImageUpload = useCallback(async (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFeedback("Please select a valid image file.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setFeedback("Please choose an image smaller than 20 MB.");
      return;
    }

    try {
      await saveUploadedImage(file);

      updateTheme({
        imageSource: "upload",
        imageUrl: "",
      });

      setFeedback("Background image uploaded successfully.");
    } catch (error) {
      console.error("Image upload failed:", error);
      setFeedback(error.message || "Could not upload the image.");
    }
  }, [updateTheme]);

  const handleImageUrlChange = useCallback((value) => {
    if (value.trim() && theme.imageSource === "upload") {
      removeUploadedImage().catch((error) => {
        console.error("Could not remove previous uploaded image:", error);
      });
    }

    updateTheme({
      imageSource: value.trim() ? "url" : "none",
      imageUrl: value,
    });
  }, [theme.imageSource, updateTheme]);

  const clearBackground = useCallback(async () => {
    try {
      await removeUploadedImage();
    } catch (error) {
      console.error("Could not remove stored background:", error);
    }

    updateTheme({
      imageSource: "none",
      imageUrl: "",
    });

    setFeedback("Custom background removed.");
  }, [updateTheme]);

  const resetTheme = useCallback(async () => {
    try {
      await removeUploadedImage();
    } catch (error) {
      console.error("Could not clear stored background:", error);
    }

    setTheme({ ...DEFAULT_THEME });
    setFeedback("Midnight Arena restored.");
  }, []);

  const value = useMemo(() => ({
  theme,
  studioOpen,
  setStudioOpen,
  updateTheme,
  handleImageUpload,
  handleImageUrlChange,
  clearBackground,
  resetTheme,
  feedback,
  setFeedback,
  uploadedImage,
}), [
  theme,
  studioOpen,
  updateTheme,
  handleImageUpload,
  handleImageUrlChange,
  clearBackground,
  resetTheme,
  feedback,
  uploadedImage,
]);

  return (
    <BackgroundContext.Provider value={value}>
      {children}
    </BackgroundContext.Provider>
  );
}

export function useBackgroundStudio() {
  const context = useContext(BackgroundContext);

  if (!context) {
    throw new Error(
      "useBackgroundStudio must be used inside BackgroundProvider."
    );
  }

  return context;
}

/* --------------------------------------------------
   Background Studio Interface
-------------------------------------------------- */

export default function BackgroundStudio() {
  const {
    theme,
    studioOpen,
    setStudioOpen,
    updateTheme,
    handleImageUpload,
    handleImageUrlChange,
    clearBackground,
    resetTheme,
    feedback,
    setFeedback,
    uploadedImage,
  } = useBackgroundStudio();

  if (!studioOpen) return null;

  const activeImage =
    theme.imageSource === "url"
      ? theme.imageUrl.trim()
      : theme.imageSource === "upload"
        ? uploadedImage
        : "";

  const colorControls = [
    { key: "background", label: "Background" },
    { key: "panels", label: "Panels" },
    { key: "accent", label: "Accent" },
    { key: "text", label: "Text" },
    { key: "success", label: "Success" },
  ];

  function closeStudio() {
    setStudioOpen(false);
    setFeedback("");
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      closeStudio();
    }
  }

  return (
    <div
      className="background-studio-backdrop"
      onMouseDown={handleBackdropClick}
    >
      <section
        className="background-studio"
        role="dialog"
        aria-modal="true"
        aria-labelledby="background-studio-title"
      >
        <header className="background-studio-header">
          <div>
            <span className="background-studio-eyebrow">
              PERSONALIZATION
            </span>

            <h2 id="background-studio-title">
              Background Studio
            </h2>

            <p>
              Shape the atmosphere of your chess workspace.
            </p>
          </div>

          <button
            className="background-studio-close"
            onClick={closeStudio}
            aria-label="Close Background Studio"
            title="Close"
          >
            <X size={20} />
          </button>
        </header>

        <div className="background-studio-content">

          {/* Color palette */}

          <section className="studio-section">
            <div className="studio-section-heading">
              <div>
                <h3>Color palette</h3>
                <p>Customize the main interface colors.</p>
              </div>
            </div>

            <div className="studio-color-grid">
              {colorControls.map((control) => (
                <label
                  className="studio-color-control"
                  key={control.key}
                >
                  <span>{control.label}</span>

                  <div className="studio-color-input">
                    <input
                      type="color"
                      value={theme[control.key]}
                      onChange={(event) =>
                        updateTheme({
                          [control.key]: event.target.value,
                        })
                      }
                    />

                    <span>{theme[control.key].toUpperCase()}</span>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* Image upload and URL */}

          <section className="studio-section">
            <div className="studio-section-heading">
              <div>
                <h3>Background image</h3>
                <p>Use an image from your computer or the web.</p>
              </div>
            </div>

            <label className="studio-upload-button">
              <Upload size={17} />
              <span>Upload Image</span>

              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  handleImageUpload(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>

            <div className="studio-url-field">
              <label htmlFor="studio-image-url">
                Image URL
              </label>

              <input
                id="studio-image-url"
                type="url"
                placeholder="https://example.com/image.jpg"
                value={theme.imageUrl}
                onChange={(event) =>
                  handleImageUrlChange(event.target.value)
                }
              />
            </div>

            {theme.imageSource !== "none" && (
              <button
                className="studio-clear-button"
                onClick={clearBackground}
              >
                Remove custom background
              </button>
            )}
          </section>

          {/* Image adjustments */}

          <section className="studio-section">
            <div className="studio-section-heading">
              <div>
                <h3>Image adjustments</h3>
                <p>Fine-tune the appearance of your background.</p>
              </div>
            </div>

            <label className="studio-range-control">
              <span>
                <Sun size={16} />
                Brightness
                <strong>{theme.brightness}%</strong>
              </span>

              <input
                type="range"
                min="50"
                max="150"
                value={theme.brightness}
                onChange={(event) =>
                  updateTheme({
                    brightness: Number(event.target.value),
                  })
                }
              />
            </label>

            <label className="studio-range-control">
              <span>
                <Contrast size={16} />
                Dark overlay
                <strong>{theme.overlay}%</strong>
              </span>

              <input
                type="range"
                min="0"
                max="80"
                value={theme.overlay}
                onChange={(event) =>
                  updateTheme({
                    overlay: Number(event.target.value),
                  })
                }
              />
            </label>

            <label className="studio-range-control">
              <span>
                <ImagePlus size={16} />
                Horizontal position
                <strong>{theme.positionX}%</strong>
              </span>

              <input
                type="range"
                min="0"
                max="100"
                value={theme.positionX}
                onChange={(event) =>
                  updateTheme({
                    positionX: Number(event.target.value),
                  })
                }
              />
            </label>
          </section>

          {/* Preview */}

          <section className="studio-section">
            <div className="studio-section-heading">
              <div>
                <h3>Live preview</h3>
                <p>Preview your selected colors and image.</p>
              </div>
            </div>

            <div
              className="studio-preview"
              style={{
                backgroundColor: theme.background,
              }}
            >
              {activeImage && (
  <div
    className="studio-preview-image"
    style={{
      backgroundImage: `url(${JSON.stringify(activeImage)})`,
      backgroundPosition: `${theme.positionX}% center`,
      filter: `brightness(${theme.brightness / 100})`,
    }}
  />
)}

              <div
                className="studio-preview-overlay"
                style={{
                  backgroundColor: `rgba(0, 0, 0, ${theme.overlay / 100})`,
                }}
              />

              <div className="studio-preview-content">
                <span>THE FIONA GAMBIT</span>
                <h3>Think Deeper.</h3>
                <h3>Play Bolder.</h3>

                <div
                  className="studio-preview-panel"
                  style={{ background: theme.panels }}
                >
                  <span style={{ color: theme.text }}>
                    Your chess workspace
                  </span>

                  <div
                    className="studio-preview-accent"
                    style={{ background: theme.accent }}
                  />

                  <small style={{ color: theme.success }}>
                    Ready to play
                  </small>
                </div>
              </div>
            </div>
          </section>
        </div>

        <footer className="background-studio-footer">
          <span className="studio-feedback" role="status">
            {feedback}
          </span>

          <div>
            <button
              className="studio-reset-button"
              onClick={resetTheme}
            >
              <RotateCcw size={15} />
              Midnight Arena
            </button>

            <button
              className="studio-done-button"
              onClick={closeStudio}
            >
              Done
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}