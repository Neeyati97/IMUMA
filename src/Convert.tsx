import { useNavigate } from "react-router-dom";
import { useRef, useState } from "react";
import "./App.css";

export default function Convert() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [outputFormat, setOutputFormat] = useState("png");
  const [quality, setQuality] = useState(90);

  const [convertedUrl, setConvertedUrl] = useState("");
  const [convertedName, setConvertedName] = useState("");
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState("");

  const handleFile = (file: File) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (convertedUrl) {
      URL.revokeObjectURL(convertedUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));

    setConvertedUrl("");
    setConvertedName("");
    setConvertError("");
  };

  const handleConvert = async () => {
    if (!selectedFile) return;

    setConverting(true);
    setConvertError("");

    if (convertedUrl) {
      URL.revokeObjectURL(convertedUrl);
      setConvertedUrl("");
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/image/convert?output_format=${outputFormat}&quality=${quality}`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Could not convert image");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const originalName = selectedFile.name.replace(/\.[^/.]+$/, "");

      const extension = outputFormat;

      setConvertedUrl(url);
      setConvertedName(`imuma-${originalName}.${extension}`);
    } catch (error) {
      setConvertError(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setConverting(false);
    }
  };

  const resetConverter = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (convertedUrl) {
      URL.revokeObjectURL(convertedUrl);
    }

    setSelectedFile(null);
    setPreviewUrl("");
    setConvertedUrl("");
    setConvertedName("");
    setConvertError("");
    setOutputFormat("png");
    setQuality(90);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <main className="tool-page convert-page">
      <header className="tool-nav">
        <button
          className="home-link"
          onClick={() => navigate("/")}
        >
          ← imuma
        </button>

        <span className="page-count">02 / 03</span>
      </header>

      <section className="convert-layout">
        <div className="convert-copy">
          <p className="eyebrow">
            wrong format? cute problem.
          </p>

          <h1>convert it.</h1>

          <p className="tool-description">
            bring the image. pick what you want it to become. imuma handles
            the awkward format stuff.
          </p>

          <div className="format-strip">
            <span>PNG</span>
            <span>JPG</span>
            <span>WEBP</span>
            <span>JPEG</span>
            <span>JFIF</span>
          </div>
        </div>

        <div className="convert-character-wrap">
          <div className="convert-backdrop"></div>

          <img
            src="/characters/uma-convert.png"
            alt=""
            className="convert-character"
          />

          <img
            src="/stickers/pink-flowers.png"
            alt=""
            className="convert-flowers"
          />
        </div>
      </section>

      <section className="convert-workspace">
        <div
          className="convert-upload"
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
                className="convert-preview-image"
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

              <h2>give me an image</h2>

              <p>
                drop it here or choose from your computer
              </p>

              <button className="choose-button">
                choose image
              </button>
            </>
          )}
        </div>

        <div className="convert-arrow">
          <span>→</span>
        </div>

        <div className="format-card">
          <p className="format-label">
            turn it into
          </p>

          <div className="format-options">
            <button
              className={
                outputFormat === "png"
                  ? "format-active"
                  : ""
              }
              onClick={() => setOutputFormat("png")}
            >
              PNG
            </button>

            <button
              className={
                outputFormat === "jpg"
                  ? "format-active"
                  : ""
              }
              onClick={() => setOutputFormat("jpg")}
            >
              JPG
            </button>

            <button
              className={
                outputFormat === "webp"
                  ? "format-active"
                  : ""
              }
              onClick={() => setOutputFormat("webp")}
            >
              WEBP
            </button>

            <button
              className={
                outputFormat === "jpeg"
                  ? "format-active"
                  : ""
              }
              onClick={() => setOutputFormat("jpeg")}
            >
              JPEG
            </button>
          </div>

          {!selectedFile ? (
            <p className="format-hint">
              more controls appear after you add an image ♡
            </p>
          ) : (
            <div className="convert-controls">
              {(outputFormat === "jpg" ||
                outputFormat === "jpeg" ||
                outputFormat === "webp") && (
                <div className="quality-control">
                  <div className="quality-row">
                    <span>quality</span>
                    <strong>{quality}%</strong>
                  </div>

                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={quality}
                    onChange={(event) =>
                      setQuality(
                        Number(event.target.value)
                      )
                    }
                  />
                </div>
              )}

              <button
                className="convert-action"
                onClick={handleConvert}
                disabled={converting}
              >
                {converting
                  ? "doing format magic..."
                  : `convert to ${outputFormat.toUpperCase()} →`}
              </button>

              {convertError && (
                <p className="convert-error">
                  {convertError}
                </p>
              )}

              {convertedUrl && (
                <div className="convert-result">
                  <span>
                    converted successfully ♡
                  </span>

                  <a
                    href={convertedUrl}
                    download={convertedName}
                    className="convert-download"
                  >
                    download ↓
                  </a>
                </div>
              )}

              <button
                className="convert-another"
                onClick={resetConverter}
              >
                clear image
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}