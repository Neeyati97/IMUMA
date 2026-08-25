import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
} from "react-router-dom";

import Rescue from "./Rescue";
import Convert from "./Convert";
import Wallpaper from "./Wallpaper";
import "./App.css";

function Home() {
  const navigate = useNavigate();

  return (
    <main className="home-page">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">your little image workshop</p>

          <div className="title-row">
            <h1>imuma</h1>

            <img
              src="/stickers/blue-flower.png"
              alt=""
              className="title-flower"
            />
          </div>

          <p className="intro">
            rescue tiny images, switch formats and turn the pictures you love
            into wallpapers worth keeping.
          </p>
        </div>

        <div className="hero-visual">
          <div className="character-backdrop"></div>

          <img
            src="/characters/uma-home.png"
            alt="Imuma character"
            className="hero-character"
          />

          <img
            src="/stickers/camera.png"
            alt=""
            className="camera-sticker"
          />

          <img
            src="/stickers/stars.png"
            alt=""
            className="stars-sticker"
          />
        </div>
      </section>

      <section className="mode-grid">
        <button
          className="mode-card"
          onClick={() => navigate("/rescue")}
        >
          <span className="number">01</span>
          <span className="arrow">↗</span>

          <div>
            <h2>rescue it.</h2>
            <p>tiny image? give it some pixels.</p>
          </div>
        </button>

        <button
          className="mode-card"
          onClick={() => navigate("/convert")}
        >
          <span className="number">02</span>
          <span className="arrow">↗</span>

          <div>
            <h2>convert it.</h2>
            <p>wrong format? easy.</p>
          </div>
        </button>

        <button
            className="mode-card"
            onClick={() => navigate("/wallpaper")}
          >
          <span className="number">03</span>
          <span className="arrow">↗</span>

          <div>
            <h2>wallpaper it.</h2>
            <p>make it worthy of your screen.</p>
          </div>
        </button>
      </section>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/rescue" element={<Rescue />} />
        <Route path="/convert" element={<Convert />} />
        <Route path="/wallpaper" element={<Wallpaper />} />
      </Routes>
    </BrowserRouter>
  );
}