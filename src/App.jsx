import React, { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { Copy, Users, Plus, ArrowRight, RotateCw, Crown, LogOut, Sparkles, Volume2, VolumeX } from "lucide-react";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const QUESTIONS = {
  fun: {
    truth: [
      "What's your most embarrassing childhood memory?",
      "Who was your first crush?",
      "What's a secret talent nobody here knows about?",
      "What's the funniest lie you've ever told?",
      "What's one thing you pretend to like but actually hate?",
      "What's the most awkward text you've ever sent?",
      "What's your biggest irrational fear?",
      "If you could switch lives with anyone here, who would it be?",
      "What's the weirdest thing you've ever Googled?",
      "What's a moment you wish you could relive?"
    ],
    dare: [
      "Do your best celebrity impression for 30 seconds.",
      "Dance without music for 20 seconds.",
      "Sing the chorus of your favourite song.",
      "Do your best runway walk across the room.",
      "Speak in an accent until your next turn.",
      "Make up a silly advertisement for a random object.",
      "Tell a joke and try to make everyone laugh.",
      "Act like a robot for one full minute.",
      "Give everyone in the room a genuine compliment.",
      "Recreate your most dramatic movie scene."
    ]
  },
  spicy: {
    truth: [
      "Have you ever had a crush on someone in this room?",
      "What's the biggest romantic red flag you've ignored?",
      "Have you ever stalked someone's social media?",
      "What's the most embarrassing thing you've done to impress someone?",
      "What's your biggest relationship ick?",
      "Have you ever sent a message and immediately regretted it?",
      "What's something romantic you've always wanted to try?",
      "Who was your last secret crush?"
    ],
    dare: [
      "Deliver a dramatic romantic movie proposal to a pillow.",
      "Give someone in the group a genuine compliment.",
      "Recreate your most awkward flirting attempt.",
      "Describe your dream date in a dramatic voice.",
      "Make up a cheesy pickup line for the group.",
      "Perform a 20-second romantic movie scene with an imaginary partner.",
      "Strike a dramatic album-cover pose.",
      "Let the group choose a funny pose for your next photo."
    ]
  },
  wild: {
    truth: [
      "What's the weirdest dream you remember?",
      "What's your most ridiculous unpopular opinion?",
      "If you were arrested for something silly, what would it be?",
      "What's the strangest food combination you enjoy?",
      "What's the most chaotic thing you've done with friends?",
      "What's a completely useless skill you're proud of?"
    ],
    dare: [
      "Do your funniest evil laugh for 15 seconds.",
      "Pretend you're a news anchor reporting live from this room.",
      "Make up a rap about the person on your left.",
      "Walk like a penguin across the room.",
      "Narrate everything you do for the next minute.",
      "Invent a new dance move and teach it to everyone.",
      "Do an exaggerated slow-motion action scene.",
      "Speak like a cartoon character for two rounds."
    ]
  }
};

const makeId = () => crypto.randomUUID();
const makeCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function App() {
  const [screen, setScreen] = useState("home");
  const [name, setName] = useState("");
  const [roomInput, setRoomInput] = useState(new URLSearchParams(location.search).get("room") || "");
  const [roomCode, setRoomCode] = useState("");
  const [myId] = useState(() => sessionStorage.getItem("spin-player-id") || makeId());
  const [players, setPlayers] = useState([]);
  const [hostId, setHostId] = useState("");
  const [game, setGame] = useState({ status: "lobby", round: 1, selected: null, challengeType: null, challenge: null, previous: null, level: "fun" });
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [sound, setSound] = useState(true);
  const channelRef = useRef(null);
  const playersRef = useRef([]);
  const gameRef = useRef(game);
  const hostRef = useRef("");
  const nameRef = useRef(name);

  useEffect(() => { sessionStorage.setItem("spin-player-id", myId); }, [myId]);
  useEffect(() => { playersRef.current = players; }, [players]);
  useEffect(() => { gameRef.current = game; }, [game]);
  useEffect(() => { hostRef.current = hostId; }, [hostId]);
  useEffect(() => { nameRef.current = name; }, [name]);

  const isHost = myId === hostId;
  const inviteUrl = useMemo(() => `${location.origin}${location.pathname}?room=${roomCode}`, [roomCode]);

  function publish(type, payload = {}) {
    const ch = channelRef.current;
    if (!ch) return;
    ch.send({ type: "broadcast", event: type, payload: { ...payload, sender: myId, sentAt: Date.now() } });
  }

  function applySnapshot(payload) {
    if (!payload || payload.sender === myId) return;
    if (payload.hostId) setHostId(payload.hostId);
    if (payload.players) setPlayers(payload.players);
    if (payload.game) setGame(payload.game);
  }

  async function connectRoom(code, playerName, creating = false) {
    if (!supabase) {
      setError("Connect Supabase first. Follow the setup steps in README.md.");
      return;
    }
    const cleanName = playerName.trim().slice(0, 20);
    if (!cleanName) { setError("Enter your name first."); return; }
    if (!/^[A-Z0-9]{4,8}$/.test(code)) { setError("Room codes use 4–8 letters or numbers."); return; }
    setError("");
    if (channelRef.current) await supabase.removeChannel(channelRef.current);
    const initialHost = creating ? myId : "";
    const initialPlayers = creating ? [{ id: myId, name: cleanName, joinedAt: Date.now() }] : [];
    const initialGame = { status: "lobby", round: 1, selected: null, challengeType: null, challenge: null, previous: null, level: "fun" };
    setRoomCode(code);
    setName(cleanName);
    nameRef.current = cleanName;
    if (creating) {
      setHostId(myId); hostRef.current = myId;
      setPlayers(initialPlayers); playersRef.current = initialPlayers;
      setGame(initialGame); gameRef.current = initialGame;
    }
    const channel = supabase.channel(`spin-room-${code}`, {
      config: { broadcast: { self: false }, presence: { key: myId } }
    });
    channelRef.current = channel;
    channel.on("broadcast", { event: "snapshot" }, ({ payload }) => applySnapshot(payload));
    channel.on("broadcast", { event: "join" }, ({ payload }) => {
      if (hostRef.current === myId) {
        const current = playersRef.current;
        if (!current.some(p => p.id === payload.player?.id) && current.length < 16) {
          const updated = [...current, payload.player];
          setPlayers(updated); playersRef.current = updated;
          publish("snapshot", { hostId: myId, players: updated, game: gameRef.current });
        }
      }
    });
    channel.on("broadcast", { event: "players" }, ({ payload }) => {
      if (payload.sender !== myId) { setPlayers(payload.players || []); playersRef.current = payload.players || []; }
    });
    channel.on("broadcast", { event: "game" }, ({ payload }) => {
      if (payload.sender !== myId) { setGame(payload.game); gameRef.current = payload.game; }
    });
    channel.on("broadcast", { event: "host" }, ({ payload }) => {
      setHostId(payload.hostId); hostRef.current = payload.hostId;
    });
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      const onlineIds = Object.keys(state);
      if (creating && hostRef.current === myId) {
        publish("snapshot", { hostId: myId, players: playersRef.current, game: gameRef.current });
      }
      setPlayers(current => current.map(p => ({ ...p, online: onlineIds.includes(p.id) })));
    });
    const status = await channel.subscribe(async (s) => {
      if (s === "SUBSCRIBED") {
        await channel.track({ id: myId, name: cleanName, joinedAt: Date.now() });
        if (creating) {
          setScreen("room");
          publish("snapshot", { hostId: myId, players: initialPlayers, game: initialGame });
        } else {
          publish("join", { player: { id: myId, name: cleanName, joinedAt: Date.now() } });
          setScreen("room");
          setTimeout(() => publish("request-snapshot", { requester: myId }), 500);
        }
      }
      if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") setError("Couldn't connect to this room. Check your internet and room code.");
    });
    channel.on("broadcast", { event: "request-snapshot" }, ({ payload }) => {
      if (hostRef.current === myId && payload.requester !== myId) {
        publish("snapshot", { hostId: myId, players: playersRef.current, game: gameRef.current });
      }
    });
  }

  async function createRoom() {
    const code = makeCode();
    await connectRoom(code, name, true);
  }
  async function joinRoom() {
    await connectRoom(roomInput.trim().toUpperCase(), name, false);
  }

  function updatePlayers(next) {
    setPlayers(next); playersRef.current = next;
    publish("players", { players: next });
  }
  function updateGame(next) {
    setGame(next); gameRef.current = next;
    publish("game", { game: next });
  }

  function startGame() {
    if (!isHost || players.length < 2) return;
    updateGame({ ...game, status: "playing", round: 1, selected: null, challengeType: null, challenge: null, previous: null });
  }
  function spinBottle() {
    if (!isHost || isSpinning || players.length < 2) return;
    setIsSpinning(true);
    const pool = players.filter(p => p.id !== game.previous);
    const selected = pick(pool.length ? pool : players);
    const extra = 1800 + Math.floor(Math.random() * 1080);
    const nextRotation = rotation + 360 * 5 + extra;
    setRotation(nextRotation);
    setTimeout(() => {
      const next = { ...gameRef.current, selected, challengeType: null, challenge: null };
      updateGame(next);
      setIsSpinning(false);
    }, 2300);
    publish("spin-start", { rotation: nextRotation });
  }
  useEffect(() => {
    const ch = channelRef.current;
    if (!ch) return;
    const handler = ({ payload }) => {
      if (payload.sender !== myId && typeof payload.rotation === "number") {
        setIsSpinning(true); setRotation(payload.rotation);
        setTimeout(() => setIsSpinning(false), 2300);
      }
    };
    ch.on("broadcast", { event: "spin-start" }, handler);
  }, [roomCode, myId]);

  function chooseChallenge(type) {
    if (!isHost || !game.selected) return;
    const challenge = pick(QUESTIONS[game.level][type]);
    updateGame({ ...game, challengeType: type, challenge });
  }
  function nextRound() {
    if (!isHost) return;
    updateGame({ ...game, round: game.round + 1, previous: game.selected?.id || null, selected: null, challengeType: null, challenge: null });
  }
  function leaveRoom() {
    if (channelRef.current && supabase) supabase.removeChannel(channelRef.current);
    channelRef.current = null;
    setScreen("home"); setRoomCode(""); setPlayers([]); setHostId(""); setGame({ status: "lobby", round: 1, selected: null, challengeType: null, challenge: null, previous: null, level: "fun" });
    history.replaceState({}, "", location.pathname);
  }
  async function copyInvite() {
    try { await navigator.clipboard.writeText(inviteUrl); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch { setError("Copy failed — copy this link manually: " + inviteUrl); }
  }

  if (screen === "home") return (
    <main className="app-shell">
      <section className="hero">
        <div className="eyebrow"><Sparkles size={14}/> THE ONLINE PARTY GAME</div>
        <h1>SPIN THE<br/><span>BOTTLE</span></h1>
        <p>One bottle. One room. Everyone in the game.</p>
        <div className="hero-bottle">🍾</div>
        <div className="hero-glow"/>
      </section>
      <section className="home-card">
        <label className="field-label">YOUR PLAYER NAME</label>
        <input value={name} onChange={e => setName(e.target.value)} maxLength={20} placeholder="What should we call you?" />
        <button className="btn btn-primary full" onClick={createRoom}><Plus size={18}/> Create a new room</button>
        <div className="or"><span/> OR <span/></div>
        <label className="field-label">HAVE A ROOM CODE?</label>
        <div className="join-row">
          <input value={roomInput} onChange={e => setRoomInput(e.target.value.toUpperCase())} maxLength={8} placeholder="ENTER CODE" />
          <button className="btn btn-secondary" onClick={joinRoom}>Join <ArrowRight size={16}/></button>
        </div>
        {!supabase && <div className="notice">⚙️ Setup needed: add your Supabase URL and anon key to the <code>.env</code> file. See README.md.</div>}
        {error && <div className="error">{error}</div>}
      </section>
      <footer>TRUTH • DARE • GOOD TIMES <span>✦</span></footer>
    </main>
  );

  return (
    <main className="app-shell room-shell">
      <header className="topbar">
        <button className="brand" onClick={leaveRoom}>🍾 <span>SPIN THE BOTTLE</span></button>
        <button className="icon-btn" onClick={() => setSound(!sound)} title="Toggle sound">{sound ? <Volume2/> : <VolumeX/>}</button>
      </header>
      <section className="room-banner">
        <div><div className="field-label">ROOM CODE</div><div className="room-code">{roomCode}</div></div>
        <button className="btn btn-secondary" onClick={copyInvite}><Copy size={16}/>{copied ? "Copied!" : "Share invite"}</button>
      </section>
      <div className="room-grid">
        <section className="panel players-panel">
          <div className="panel-heading"><div><Users size={18}/> Players <span className="count">{players.length}/16</span></div><span className="live-dot">LIVE</span></div>
          <div className="player-list">
            {players.map((p, i) => <div className={`player-row ${game.selected?.id === p.id ? "chosen" : ""}`} key={p.id}>
              <div className="avatar">{["✦","☾","♛","✧","❋","◈"][i % 6]}</div>
              <div className="player-name">{p.name}{p.id === hostId && <span className="host-tag"><Crown size={11}/> HOST</span>}{p.id === myId && <small>YOU</small>}</div>
              <span className={`online ${p.online === false ? "offline" : ""}`}/>
              {isHost && p.id !== myId && game.status === "lobby" && <button className="remove" onClick={() => updatePlayers(players.filter(x => x.id !== p.id))}>×</button>}
            </div>)}
            {players.length === 0 && <p className="muted">Waiting for players to join…</p>}
          </div>
          {game.status === "lobby" && <div className="lobby-note">Share your invite link to bring everyone into the room.</div>}
          {isHost && game.status === "lobby" && <button className="btn btn-primary full" disabled={players.length < 2} onClick={startGame}>Start game <ArrowRight size={17}/></button>}
          {!isHost && game.status === "lobby" && <div className="waiting">✦ Waiting for the host to start…</div>}
        </section>
        <section className="panel game-panel">
          <div className="game-top"><div><div className="field-label">ROUND</div><strong>{game.round}</strong></div><div className="mode-select"><label className="field-label">MODE</label><select value={game.level} disabled={!isHost || game.status !== "lobby"} onChange={e => updateGame({...game, level:e.target.value})}><option value="fun">Fun & friendly</option><option value="spicy">Spicy</option><option value="wild">Wild</option></select></div></div>
          <div className={`bottle-stage ${isSpinning ? "spinning" : ""}`}><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="bottle" style={{ transform: `rotate(${rotation}deg)` }}>🍾</div><div className="stage-spark">✦</div></div>
          {game.status === "lobby" ? <div className="game-prompt">The party starts when the host hits start.</div> : <>
            {!game.selected && <><div className="game-prompt">{isHost ? "Ready? Give the bottle a spin." : "The host controls the bottle. Get ready!"}</div>{isHost && <button className="btn btn-primary full spin-btn" disabled={isSpinning} onClick={spinBottle}><RotateCw size={18}/> {isSpinning ? "Spinning…" : "SPIN THE BOTTLE"}</button>}</>}
            {game.selected && <div className="selected-card"><div className="field-label">THE BOTTLE HAS CHOSEN</div><h2>🎉 {game.selected.name}</h2>
              {!game.challengeType ? <>{isHost ? <><p>Choose your challenge.</p><div className="choice-row"><button className="truth" onClick={() => chooseChallenge("truth")}>💬 TRUTH</button><button className="dare" onClick={() => chooseChallenge("dare")}>🔥 DARE</button></div></> : <p>Waiting for the host to choose Truth or Dare…</p>}</> : <><div className={`challenge ${game.challengeType}`}><span>{game.challengeType === "truth" ? "💬 TRUTH" : "🔥 DARE"}</span><p>{game.challenge}</p></div>{isHost && <div className="choice-row"><button className="btn btn-secondary" onClick={() => chooseChallenge(game.challengeType)}>Another one</button><button className="btn btn-primary" onClick={nextRound}>Next round <ArrowRight size={16}/></button></div>}</>}
            </div>}
          </>}
        </section>
      </div>
      <div className="room-footer"><span>ROOM {roomCode}</span><button onClick={leaveRoom}><LogOut size={14}/> Leave room</button></div>
      {error && <div className="error">{error}</div>}
    </main>
  );
}

export default App;
