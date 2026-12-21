import { useCallback, useEffect, useRef, useState } from "react";

type Phase = "loading" | "title" | "playing" | "paused";
type MWBridge = {
  paused: boolean;
  title: boolean;
  ready: boolean;
  quality?: "low" | "med" | "high";
  setQuality?: (q: "low" | "med" | "high") => void;
  setAutoQuality?: (v: boolean) => void;
  autoQuality?: boolean;
  newGame?: () => void;
  saveNow?: () => void;
  start?: () => void;
};
const MW = () => (window as unknown as { __MW?: MWBridge }).__MW;
const isTouch = typeof matchMedia !== "undefined" && matchMedia("(pointer:coarse)").matches;

let gamePromise: Promise<unknown> | null = null;
const loadGame = () => (gamePromise ??= import("./game/game.js").then((m) => m.default()));

const key = (code: string) => {
  window.dispatchEvent(new KeyboardEvent("keydown", { code, key: code, bubbles: true }));
  window.dispatchEvent(new KeyboardEvent("keyup", { code, key: code, bubbles: true }));
};

const FEATURES = [
  "🏙 Enterable city", "🚗 Cars & drifting", "🚓 Police chases", "🏦 Bank heists", "🛸 Area 51 & UFO",
  "🚀 NASA · Moon · Mars", "🎡 Fun fair & mall", "🎰 Casino & concerts", "💍 Marriage & family", "🧱 Build anything",
  "📱 Phone & GPS map", "🌐 Multiplayer",
];

function Hud({ off }: { off: boolean }) {
  const [helpMin, setHelpMin] = useState(false);
  return (
    <div className={"hud" + (off ? " off" : "")}>
      <div id="labels" />
      <div className="vignette" />
      <div id="flash" />
      <div id="cross" />
      <div id="msg" />
      <div id="hint" />
      <div id="upd" className="ui" />
      <div id="stars" />
      <div id="info" />

      {/* player card */}
      <div className="pcard glass">
        <div className="top">
          <div className="avatar">🧑</div>
          <div>
            <div className="money" id="h-money">$0</div>
            <div className="sub">
              <span>☠ <b id="h-kills">0</b></span>
              <span id="h-mode" />
            </div>
          </div>
        </div>
        <div id="hp"><i /></div>
        <div className="hpline"><span>Health</span><span id="hpnum">100 / 100</span></div>
        <div id="hg"><i /></div>
        <div className="hpline"><span>Hunger</span><span id="hgnum">100%</span></div>
      </div>

      {/* toolbar */}
      <div className="toolbar-wrap">
        <div id="toolbar" className="glass ui">
          <button className="tbtn" title="Phone (P)" onClick={() => key("KeyP")}>📱</button>
          <button className="tbtn" title="Map (N)" onClick={() => key("KeyN")}>🗺</button>
          <button className="tbtn" title="Chat with NPCs (T)" onClick={() => key("KeyT")}>💬</button>
          <button id="mpbtn" title="Multiplayer">🌐</button>
          <button id="gear" title="NPC AI brain">⚙</button>
          <button id="mute" title="Sound (M)">🔊</button>
          <button className="tbtn" title="Fullscreen" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}>⛶</button>
          <button className="tbtn" title="Menu (Esc)" onClick={() => window.dispatchEvent(new CustomEvent("mw-menu"))}>☰</button>
        </div>
        <div id="ver" />
        <div id="aistat" />
        <div id="log" />
      </div>

      {/* hotbar + minimap + help */}
      <div id="hot" className="ui" />
      <div className="mini-wrap ui">
        <canvas id="mini" />
        <div className="n">N</div>
      </div>
      
      <div id="help" className={"glass ui" + (helpMin ? " min" : "")}>
        <div className="h"><span>Controls</span><button style={{ background: "none", border: 0, color: "#fff", cursor: "pointer" }} onClick={() => setHelpMin((v) => !v)}>{helpMin ? "＋" : "－"}</button></div>
        <div className="r"><span>Move / Run</span><span><kbd>WASD</kbd> <kbd>Shift</kbd></span></div>
        <div className="r"><span>Jump</span><kbd>Space</kbd></div>
        <div className="r"><span>Use / Car / Door</span><kbd>E</kbd></div>
        <div className="r"><span>Build ⇄ Fight</span><kbd>Q</kbd></div>
        <div className="r"><span>Shoot / Place</span><kbd>Click</kbd></div>
        <div className="r"><span>Punch / Break</span><span><kbd>F</kbd> <kbd>R-Click</kbd></span></div>
        <div className="r"><span>Weapon · Blocks</span><span><kbd>R</kbd> <kbd>1-6</kbd></span></div>
        <div className="r"><span>Phone · Map · Chat</span><span><kbd>P</kbd> <kbd>N</kbd> <kbd>T</kbd></span></div>
        <div className="r"><span>View · Stats</span><span><kbd>V</kbd> <kbd>F3</kbd></span></div>
      </div>

      {/* touch controls */}
      <div id="joy" />
      <div className="b" id="chatbtn">CHAT</div>
      <div className="b" id="cam">VIEW</div>
      <div className="b" id="mode">MODE</div>
      <div className="b" id="car">CAR</div>
      <div className="b" id="jump">JUMP</div>
      <div className="b" id="place">PLACE</div>
      <div className="b" id="brk">BREAK</div>
      <div className="b" id="col">BLOCK</div>

      {/* panels (shop, multiplayer, AI) */}
      <div id="shop" style={{ display: "none" }}>
        <b>Shop</b> <span id="shopmoney" />
        <div id="shopitems" style={{ marginTop: 12 }} />
        <button id="shopclose" style={{ marginTop: 10 }}>Close</button>
      </div>
      <div id="chatbar" style={{ display: "none" }}>
        <input id="chatin" placeholder="Talk to your NPCs (e.g. Archie, build a house near me)" maxLength={300} />
        <button id="chatsend">Send</button>
      </div>
      <div id="mp" style={{ display: "none" }}>
        <b>Multiplayer</b>
        <div id="mpstat" style={{ margin: "10px 0" }} />
        Your name<input id="mpname" maxLength={16} />
        <button id="mphost">Host a room</button>
        <div style={{ height: 14 }} />
        Join a friend: room code
        <input id="mpcode" maxLength={8} placeholder="e.g. K7Q2M" style={{ textTransform: "uppercase" }} />
        <button id="mpjoin">Join</button> <button id="mpleave">Leave</button> <button id="mpclose">Close</button>
        <div style={{ marginTop: 12, fontSize: 12, opacity: 0.7 }}>The host keeps the game open. Friends see you, share the blocks you build and talk to your NPCs. Chat with players by typing !hello</div>
      </div>
      <div id="panel" style={{ display: "none" }}>
        <b>NPC brain (RelayAPI)</b>
        <div style={{ height: 12 }} />
        Relay URL<input id="relurl" />
        API key (saved on this device only)<input id="relkey" type="password" placeholder="paste your relay key" />
        <button id="adminbtn" style={{ marginBottom: 8 }}>Admin mode: OFF</button><br />
        <button id="adminnums" style={{ marginBottom: 8 }}>Admin: get everyone's number</button><br />
        <button id="relsave">Save</button> <button id="relclose">Close</button> <button id="reltest">Test connection</button>
        <div id="relres" style={{ marginTop: 10, fontSize: 12, wordBreak: "break-word" }} />
      </div>
    </div>
  );
}

export default function App() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [q, setQ] = useState<"low" | "med" | "high">("med");
  const [autoQ, setAutoQ] = useState(false);
  const phaseRef = useRef<Phase>("loading");
  phaseRef.current = phase;

  // boot the game once the HUD markup exists (after first paint, so the loading screen is visible)
  useEffect(() => {
    let dead = false;
    const t = setTimeout(() => {
      loadGame()
        .then(() => {
          if (dead) return;
          const m = MW();
          if (m?.quality) setQ(m.quality);
          if (m?.autoQuality !== undefined) setAutoQ(!!m.autoQuality);
          setPhase("title");
        })
        .catch((e) => console.error("Game failed to start", e));
    }, 80);
    return () => {
      dead = true;
      clearTimeout(t);
    };
  }, []);

  const lock = useCallback(() => {
    if (isTouch) return;
    const cv = document.querySelector("body > canvas") as HTMLCanvasElement | null;
    try {
      cv?.requestPointerLock?.();
    } catch {
      /* ignore */
    }
  }, []);

  const play = useCallback(() => {
    const m = MW();
    if (!m) return;
    m.paused = false;
    m.title = false;
    m.start?.();
    setPhase("playing");
    lock();
    if (isTouch) document.documentElement.requestFullscreen?.().catch(() => {});
  }, [lock]);

  const pause = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    const m = MW();
    if (m) m.paused = true;
    document.exitPointerLock?.();
    m?.saveNow?.();
    setPhase("paused");
  }, []);

  const resume = useCallback(() => {
    const m = MW();
    if (m) m.paused = false;
    setPhase("playing");
    lock();
  }, [lock]);

  // Esc / losing pointer lock opens the pause menu (unless a game panel such as the phone or shop caused it)
  useEffect(() => {
    const panelOpen = () => {
      const ids = ["shop", "mp", "panel", "phone", "chatbar"];
      if (ids.some((id) => { const el = document.getElementById(id); return el && el.style.display !== "none" && getComputedStyle(el).display !== "none"; })) return true;
      const bm = document.querySelector(".bigmap") as HTMLElement | null;
      return !!bm && bm.style.display !== "none";
    };
    const onLock = () => {
      if (document.pointerLockElement || phaseRef.current !== "playing" || isTouch) return;
      setTimeout(() => {
        if (phaseRef.current === "playing" && !document.pointerLockElement && !panelOpen()) pause();
      }, 160);
    };
    const onMenu = () => (phaseRef.current === "playing" ? pause() : phaseRef.current === "paused" ? resume() : undefined);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape" && phaseRef.current === "paused") resume();
      if (e.code === "KeyH" && phaseRef.current === "playing" && !panelOpen()) document.getElementById("help")?.classList.toggle("min");
    };
    document.addEventListener("pointerlockchange", onLock);
    window.addEventListener("mw-menu", onMenu);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerlockchange", onLock);
      window.removeEventListener("mw-menu", onMenu);
      window.removeEventListener("keydown", onKey);
    };
  }, [pause, resume]);

  const setQuality = (v: "low" | "med" | "high") => {
    MW()?.setQuality?.(v);
    setQ(v);
  };
  const setAuto = (v: boolean) => {
    MW()?.setAutoQuality?.(v);
    setAutoQ(v);
    const m = MW();
    if (m?.quality) setQ(m.quality);
  };

  return (
    <>
      <Hud off={phase === "loading" || phase === "title"} />

      {/* loading */}
      <div className={"screen loading" + (phase === "loading" ? "" : " hide")}>
        <div className="logo" style={{ fontSize: "clamp(40px,8vw,84px)" }}>MiniWorld</div>
        <div className="loadbar"><i /></div>
        <div className="loadtxt">Building the city…</div>
      </div>

      {/* title */}
      <div className={"screen title" + (phase === "title" ? "" : " hide")}>
        <div className="logo">MiniWorld<span>Open World City</span></div>
        <div className="tagline">
          A living 3D city: drive, fight, build, rob banks, fly a UFO out of Area 51, launch to Mars, fall in love and raise a family. Every citizen has a job, a home and a phone number.
        </div>
        <button className="playbtn" onClick={play}>▶ Play</button>
        <button className="ghostbtn" style={{ marginTop: 14 }} onClick={() => { if (confirm("Delete your saved world and start fresh?")) MW()?.newGame?.(); }}>New game</button>
        <div className="features">{FEATURES.map((f) => <span className="chip" key={f}>{f}</span>)}</div>
        {!isTouch && (
          <div className="controls-grid">
            <div><kbd>WASD</kbd> move</div><div><kbd>Mouse</kbd> look &amp; aim</div>
            <div><kbd>E</kbd> use · enter car</div><div><kbd>Q</kbd> build / fight</div>
            <div><kbd>P</kbd> phone</div><div><kbd>N</kbd> map &amp; GPS</div>
          </div>
        )}
        <div className="credit">Models: Kenney, Quaternius (CC0) · Ferrari by vicent091036 (CC-BY) · Soldier by Mixamo</div>
      </div>

      {/* pause */}
      <div className={"screen pause" + (phase === "paused" ? "" : " hide")}>
        <div className="menu-card glass">
          <h2>Paused</h2>
          <button className="playbtn" onClick={resume}>Resume</button>
          <div className="lbl">Graphics</div>
          <div className="qrow">
            {(["low", "med", "high"] as const).map((v) => (
              <button key={v} className={q === v ? "on" : ""} onClick={() => setQuality(v)}>{v === "med" ? "Medium" : v === "low" ? "Low" : "High"}</button>
            ))}
          </div>
          <label className="autoq">
            <input type="checkbox" checked={autoQ} onChange={(e) => setAuto(e.target.checked)} />
            Let the game lower graphics automatically when it is slow
          </label>
          <button className="ghostbtn" style={{ marginTop: 18 }} onClick={() => document.documentElement.requestFullscreen?.()}>Fullscreen</button>
          <button className="ghostbtn" onClick={() => { MW()?.saveNow?.(); resume(); }}>Save game</button>
          <button className="ghostbtn danger" onClick={() => { if (confirm("Delete your saved world and start fresh?")) MW()?.newGame?.(); }}>New game</button>
          <div className="credit" style={{ position: "static", marginTop: 16 }}>Press Esc to resume · F3 shows performance stats</div>
        </div>
      </div>
    </>
  );
}
