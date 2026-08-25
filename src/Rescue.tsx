import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./App.css";

type ImageInfo = {
  id: string;
  filename: string;
  format: string;
  width: number;
  height: number;
  file_size: number;
  file_size_kb: number;
};

export default function Rescue() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [rescuing, setRescuing] = useState(false);
  const [rescuedUrl, setRescuedUrl] = useState("");
  const [rescueError, setRescueError] = useState("");

  const handleFile = async (file: File) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (rescuedUrl) {
      URL.revokeObjectURL(rescuedUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));

    setImageInfo(null);
    setError("");
    setRescuedUrl("");
    setRescueError("");
    setRescuing(false);

    setLoading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/image/info",
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Could not read image");
      }

      const data = await response.json();
      setImageInfo(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (file) {
      handleFile(file);
    }
  };

  const handleDrop = (
    event: React.DragEvent<HTMLDivElement>
  ) => {
    event.preventDefault();

    const file = event.dataTransfer.files?.[0];

    if (file) {
      handleFile(file);
    }
  };

  const handleRescue = async () => {
    if (!selectedFile) return;

    setRescuing(true);
    setRescueError("");

    if (rescuedUrl) {
      URL.revokeObjectURL(rescuedUrl);
      setRescuedUrl("");
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/image/rescue?scale=4",
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const data = await response.json();

        throw new Error(
          data.detail || "Could not rescue image"
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      setRescuedUrl(url);
    } catch (err) {
      setRescueError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setRescuing(false);
    }
  };

  const resetRescue = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (rescuedUrl) {
      URL.revokeObjectURL(rescuedUrl);
    }

    setSelectedFile(null);
    setPreviewUrl("");
    setImageInfo(null);

    setError("");
    setRescuedUrl("");
    setRescueError("");
    setRescuing(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <main className="tool-page">
      <header className="tool-nav">
        <button
          className="home-link"
          onClick={() => navigate("/")}
        >
          ← imuma
        </button>

        <span className="page-count">01 / 03</span>
      </header>

      <section className="tool-heading">
        <div>
          <p className="eyebrow">for the tiny ones</p>

          <h1>rescue it.</h1>

          <p className="tool-description">
            got a tiny, blurry little image? drop it here and we'll
            give it some room to breathe.
          </p>
        </div>

        <img
          src="/characters/uma-rescue.png"
          alt=""
          className="rescue-character"
        />
      </section>

      {!selectedFile ? (
        <section
          className="upload-card"
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="upload-icon">+</div>

          <h2>drop your tiny image here</h2>

          <p>or click anywhere in this box to choose one</p>

          <span className="file-types">
            JPG · JPEG · PNG · JFIF · WEBP
          </span>

          <button
            className="choose-button"
            type="button"
          >
            choose image
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleInputChange}
          />
        </section>
      ) : (
        <section className="rescue-preview">
          <div className="preview-image-card">
            <img
              src={rescuedUrl || previewUrl}
              alt={selectedFile.name}
              className="uploaded-preview"
            />

            <span className="original-label">
              {rescuedUrl
                ? "high fidelity · 4×"
                : "original"}
            </span>
          </div>

          <div className="image-details-card">
            <p className="details-eyebrow">
              tiny one detected
            </p>

            <h2 title={selectedFile.name}>
              {selectedFile.name.length > 5
                ? `${selectedFile.name.slice(0, 5)}...`
                : selectedFile.name}
            </h2>

            {loading && (
              <p className="loading-text">
                inspecting pixels...
              </p>
            )}

            {error && (
              <p className="upload-error">
                {error}
              </p>
            )}

            {imageInfo && (
              <>
                <div className="metadata-grid">
                  <div>
                    <span>dimensions</span>

                    <strong>
                      {imageInfo.width} × {imageInfo.height}
                    </strong>
                  </div>

                  <div>
                    <span>format</span>

                    <strong>
                      {imageInfo.format}
                    </strong>
                  </div>

                  <div>
                    <span>file size</span>

                    <strong>
                      {imageInfo.file_size_kb} KB
                    </strong>
                  </div>
                </div>

                {!rescuedUrl && (
                  <div className="rescue-engine">
                    <div className="rescue-engine-copy">
                      <span>rescue engine: </span>
                      <strong>High Fidelity · 4×</strong>
                      <p>
                        local AI enhancement powered through Vulkan.
                      </p>
                    </div>

                    <button
                      className="rescue-action"
                      onClick={handleRescue}
                      disabled={rescuing}
                    >
                      {rescuing
                        ? "rescuing pixels..."
                        : "rescue it. →"}
                    </button>
                  </div>
                )}
              </>
            )}

            {rescuing && (
              <p className="rescuing-message">
                giving those tiny pixels some attention...
              </p>
            )}

            {rescueError && (
              <p className="rescue-error">
                {rescueError}
              </p>
            )}

            {rescuedUrl && imageInfo && (
              <div className="rescue-result">
                <div className="result-heading">
                  <div>
                    <span>rescued ♡</span>

                    <strong>
                      {imageInfo.width * 4} ×{" "}
                      {imageInfo.height * 4}
                    </strong>
                  </div>

                  <a
                    href={rescuedUrl}
                    download="imuma-high-fidelity-rescue-4x.png"
                    className="download-rescue"
                  >
                    download ↓
                  </a>
                </div>
              </div>
            )}

            <button
              className="change-image"
              onClick={resetRescue}
            >
              choose another image
            </button>
          </div>
        </section>
      )}
    </main>
  );
}