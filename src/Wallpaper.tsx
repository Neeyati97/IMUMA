import { useNavigate } from "react-router-dom";
import { useRef, useState } from "react";
import "./App.css";

type Resolution = {
  width: number;
  height: number;
  label: string;
};

export default function Wallpaper() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [resolution, setResolution] = useState<Resolution>({
    width: 1920,
    height: 1080,
    label: "FULL HD",
  });

  const [mode, setMode] = useState<"fit" | "crop">("crop");
  const [enhance, setEnhance] = useState(false);

  const [wallpaperUrl, setWallpaperUrl] = useState("");
  const [wallpaperName, setWallpaperName] = useState("");
  const [processing, setProcessing] = useState(false);
  const [wallpaperError, setWallpaperError] = useState("");

  const handleFile = (file: File) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (wallpaperUrl) {
      URL.revokeObjectURL(wallpaperUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));

    setWallpaperUrl("");
    setWallpaperName("");
    setWallpaperError("");
  };

  const handleWallpaper = async () => {
    if (!selectedFile) return;

    setProcessing(true);
    setWallpaperError("");

    if (wallpaperUrl) {
      URL.revokeObjectURL(wallpaperUrl);
      setWallpaperUrl("");
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/image/wallpaper?width=${resolution.width}&height=${resolution.height}&mode=${mode}&enhance=${enhance}`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data.detail || "Could not create wallpaper"
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const originalName = selectedFile.name.replace(
        /\.[^/.]+$/,
        ""
      );

      setWallpaperUrl(url);

      setWallpaperName(
        `imuma-${originalName}-${resolution.width}x${resolution.height}.png`
      );
    } catch (error) {
      setWallpaperError(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setProcessing(false);
    }
  };

  const resetWallpaper = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (wallpaperUrl) {
      URL.revokeObjectURL(wallpaperUrl);
    }

    setSelectedFile(null);
    setPreviewUrl("");

    setWallpaperUrl("");
    setWallpaperName("");
    setWallpaperError("");

    setResolution({
      width: 1920,
      height: 1080,
      label: "FULL HD",
    });

    setMode("crop");
    setEnhance(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <main className="tool-page wallpaper-page">
      <header className="tool-nav">
        <button
          className="home-link"
          onClick={() => navigate("/")}
        >
          ← imuma
        </button>

        <span className="page-count">03 / 03</span>
      </header>

      <section className="wallpaper-layout">
        <div className="wallpaper-copy">
          <p className="eyebrow">
            give your screen something better
          </p>

          <h1>wallpaper it.</h1>

          <p className="tool-description">
            bring in the image you love and turn it into something crisp,
            balanced and ready for your screen.
          </p>

          <div className="wallpaper-presets">
            <span>FULL HD</span>
            <span>QHD</span>
            <span>4K</span>
          </div>
        </div>

        <div className="wallpaper-character-wrap">
          <div className="wallpaper-backdrop"></div>

          <img
            src="/characters/uma-wallpaper.png"
            alt=""
            className="wallpaper-character"
          />

          <img
            src="/stickers/stars.png"
            alt=""
            className="wallpaper-stars"
          />
        </div>
      </section>

      <section className="wallpaper-workspace">
        <div
          className="wallpaper-upload"
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/bmp,.jfif"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];

              if (file) {
                handleFile(file);
              }
            }}
          />

          {selectedFile ? (
            <>
              <img
                src={previewUrl}
                alt="Selected"
                className="wallpaper-preview-image"
              />

              <h2>{selectedFile.name.replace(/\.[^/.]+$/, "").slice(0, 5)}.</h2>

              <p>
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>

              <button
                className="choose-button"
                onClick={(event) => {
                  event.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                choose another
              </button>
            </>
          ) : (
            <>
              <div className="upload-icon">+</div>

              <h2>bring me the picture</h2>

              <p>
                drop an image here or choose one from your computer
              </p>

              <button className="choose-button">
                choose image
              </button>
            </>
          )}
        </div>

        <div className="wallpaper-settings">
          <p className="settings-title">
            make it screen ready
          </p>

          <div className="resolution-options">
            <button
              className={
                resolution.width === 1920
                  ? "resolution-active"
                  : ""
              }
              onClick={() =>
                setResolution({
                  width: 1920,
                  height: 1080,
                  label: "FULL HD",
                })
              }
            >
              <span>1920 × 1080</span>
              <small>FULL HD</small>
            </button>

            <button
              className={
                resolution.width === 2560
                  ? "resolution-active"
                  : ""
              }
              onClick={() =>
                setResolution({
                  width: 2560,
                  height: 1440,
                  label: "QHD",
                })
              }
            >
              <span>2560 × 1440</span>
              <small>QHD</small>
            </button>

            <button
              className={
                resolution.width === 3840
                  ? "resolution-active"
                  : ""
              }
              onClick={() =>
                setResolution({
                  width: 3840,
                  height: 2160,
                  label: "4K",
                })
              }
            >
              <span>3840 × 2160</span>
              <small>4K</small>
            </button>
          </div>

          {selectedFile ? (
            <div className="wallpaper-controls">
              <div className="wallpaper-mode-row">
                <button
                  className={
                    mode === "fit"
                      ? "wallpaper-option-active"
                      : ""
                  }
                  onClick={() => setMode("fit")}
                >
                  fit
                </button>

                <button
                  className={
                    mode === "crop"
                      ? "wallpaper-option-active"
                      : ""
                  }
                  onClick={() => setMode("crop")}
                >
                  crop
                </button>
              </div>

              <button
                className={
                  enhance
                    ? "wallpaper-enhance wallpaper-option-active"
                    : "wallpaper-enhance"
                }
                onClick={() =>
                  setEnhance((current) => !current)
                }
              >
                enhance {enhance ? "✓" : ""}
              </button>

              <button
                className="wallpaper-action"
                onClick={handleWallpaper}
                disabled={processing}
              >
                {processing
                  ? "making it screen ready..."
                  : `make ${resolution.label.toLowerCase()} wallpaper →`}
              </button>

              {wallpaperError && (
                <p className="wallpaper-error">
                  {wallpaperError}
                </p>
              )}

              {wallpaperUrl && (
                <div className="wallpaper-result">
                  <span>
                    wallpaper ready ♡
                  </span>

                  <a
                    href={wallpaperUrl}
                    download={wallpaperName}
                    className="wallpaper-download"
                  >
                    download ↓
                  </a>
                </div>
              )}

              <button
                className="wallpaper-reset"
                onClick={resetWallpaper}
              >
                clear image
              </button>
            </div>
          ) : (
            <div className="wallpaper-mini-options">
              <span>fit & crop</span>
              <span>enhance</span>
              <span>clean up</span>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}