import { ReactNode, useEffect, useMemo, useState } from "react";
import {
  ACTIONS,
  ActionId,
  ArtKey,
  GameState,
  ResourceKey,
  applyAction,
  createInitialState,
  resourceBand,
  startRun
} from "./gameLogic";

type View = "title" | "case" | "file" | "end";

const saveKey = "bamTrail.state";
const githubUrl = "https://github.com/skysmith/bam-trail";
const atlasTransforms: Record<ArtKey, string> = {
  road: "translate(0, 0)",
  shop: "translate(-25%, 0)",
  ledger: "translate(-50%, 0)",
  terminal: "translate(-75%, 0)",
  motel: "translate(0, -50%)",
  forum: "translate(-25%, -50%)",
  court: "translate(-50%, -50%)",
  cache: "translate(-75%, -50%)"
};

export function App() {
  const [game, setGame] = useState<GameState>(() => loadSavedState());
  const [view, setView] = useState<View>(game.phase === "ended" ? "end" : game.phase === "playing" ? "case" : "title");

  useEffect(() => {
    localStorage.setItem(saveKey, JSON.stringify(game));
  }, [game]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const digit = Number(event.key);
      if (view === "title" && digit === 1) {
        beginRun();
        return;
      }
      if (view === "case" && game.phase === "playing" && digit >= 1 && digit <= ACTIONS.length) {
        chooseAction(ACTIONS[digit - 1].id);
        return;
      }
      if (event.key.toLowerCase() === "f") setView("file");
      if (event.key.toLowerCase() === "c") setView(game.phase === "ended" ? "end" : "case");
      if (event.key === "Escape") setView(game.phase === "ended" ? "end" : game.phase === "title" ? "title" : "case");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game, view]);

  function beginRun() {
    const next = startRun();
    setGame(next);
    setView("case");
  }

  function resetRun() {
    const next = createInitialState();
    setGame(next);
    setView("title");
  }

  function chooseAction(action: ActionId) {
    const next = applyAction(game, action);
    setGame(next);
    setView(next.phase === "ended" ? "end" : "case");
  }

  if (view === "title") {
    return (
      <AppFrame>
        <Screen title="B A M   T R A I L">
          <div className="title-grid">
            <div>
              <PixelVignette art="road" />
              <p className="intro">
                A basement-to-Oregon brick chase. Follow the paper trail, keep your nerve, and bring the space-brick archive home before the trail goes cold.
              </p>
            </div>
            <section className="terminal-box">
              <p>CASE: FAMILY SPACE-BRICK ARCHIVE</p>
              <p>ROUTE: BASEMENT SHELVES TO BAM COUNTER</p>
              <p>RULE: RECEIPTS OR IT DIDN'T HAPPEN.</p>
              <MenuButton number={1} label="START RUN" onClick={beginRun} />
              {game.phase !== "title" && <MenuButton number={2} label="CONTINUE CASE" onClick={() => setView(game.phase === "ended" ? "end" : "case")} />}
            </section>
          </div>
        </Screen>
      </AppFrame>
    );
  }

  if (view === "file") {
    return (
      <AppFrame>
        <Screen title="C A S E   F I L E">
          <StatusBar game={game} />
          <div className="two-column">
            <section className="terminal-box">
              <h2>FOUND ITEMS</h2>
              {game.found.map((item, index) => (
                <p key={item}>{index + 1}. {item}</p>
              ))}
              <MenuButton number={1} label="RETURN TO CASE" onClick={() => setView(game.phase === "ended" ? "end" : "case")} />
            </section>
            <section className="terminal-box">
              <h2>TRAIL LOG</h2>
              {game.log.map((entry, index) => (
                <p key={`${entry.turn}-${index}`} className={`log-${entry.level}`}>
                  DAY {entry.turn}: {entry.text}
                </p>
              ))}
            </section>
          </div>
        </Screen>
      </AppFrame>
    );
  }

  if (view === "end" || game.phase === "ended") {
    return (
      <AppFrame>
        <Screen title="C A S E   C L O S E D">
          <StatusBar game={game} />
          <div className="game-grid">
            <section>
              <PixelVignette art={game.currentEvent.art} />
              <div className="trail-brief">
                <h2>{game.endingTitle ?? "PARTIAL RECOVERY"}</h2>
                <p>{game.endReason}</p>
              </div>
              <MenuButton number={1} label="START NEW RUN" onClick={beginRun} />
              <MenuButton number={2} label="CASE FILE" onClick={() => setView("file")} />
              <MenuButton number={3} label="RETURN TO TITLE" onClick={resetRun} />
            </section>
            <aside>
              <CaseMeters game={game} />
              <TrailLog game={game} />
            </aside>
          </div>
        </Screen>
      </AppFrame>
    );
  }

  return (
    <AppFrame>
      <Screen title="B A M   T R A I L">
        <StatusBar game={game} />
        <RoomStrip onFile={() => setView("file")} onReset={resetRun} />
        <div className="game-grid">
          <section>
            <PixelVignette art={game.currentEvent.art} />
            <TrailBrief game={game} />
            <ActionPanel onChoose={chooseAction} />
          </section>
          <aside>
            <CaseMeters game={game} />
            <TrailLog game={game} />
          </aside>
        </div>
      </Screen>
    </AppFrame>
  );
}

function AppFrame({ children }: { children: ReactNode }) {
  return (
    <main>
      <div className="page-shell">
        <div className="crt">{children}</div>
        <footer className="site-footer">
          <a href={githubUrl} target="_blank" rel="noreferrer">
            GITHUB / FORK / CONTRIBUTE
          </a>
        </footer>
      </div>
    </main>
  );
}

function loadSavedState(): GameState {
  try {
    const saved = localStorage.getItem(saveKey);
    if (!saved) return createInitialState();
    const parsed = JSON.parse(saved) as GameState;
    if (!parsed.resources || !parsed.currentEvent || !Array.isArray(parsed.log)) return createInitialState();
    return parsed;
  } catch {
    return createInitialState();
  }
}

function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="screen">
      <header>
        <pre>{line()}</pre>
        <h1 aria-label={readableTitle(title)}>{title}</h1>
        <pre>{line()}</pre>
      </header>
      {children}
    </div>
  );
}

function StatusBar({ game }: { game: GameState }) {
  return (
    <div className="status">
      <span>DAY {Math.min(game.turn, game.maxTurns)}</span>
      <span>MILE {game.mile}/{game.endpointMile}</span>
      <StatusValue label="GAS" value={game.resources.gas} resource="gas" />
      <StatusValue label="CASH" value={game.resources.funds} resource="funds" />
      <StatusValue label="PROOF" value={game.resources.evidence} resource="evidence" />
      <StatusValue label="NERVE" value={game.resources.nerve} resource="nerve" />
      <StatusValue label="HEAT" value={game.resources.heat} resource="heat" />
    </div>
  );
}

function StatusValue({ label, value, resource }: { label: string; value: number; resource: ResourceKey }) {
  return <span className={severityClass(resourceBand(value, resource))}>{label} {value}</span>;
}

function RoomStrip({ onFile, onReset }: { onFile: () => void; onReset: () => void }) {
  return (
    <div className="room-strip">
      <span>CASE OPEN</span>
      <span>BAM RUN</span>
      <span>NO CLOCK</span>
      <button onClick={onFile}>F FILE</button>
      <button onClick={onReset}>R RESET</button>
    </div>
  );
}

function PixelVignette({ art }: { art: ArtKey }) {
  return (
    <div className="vignette">
      <img
        aria-hidden="true"
        alt=""
        src="/assets/brick-recovery-atlas.svg"
        style={{ transform: atlasTransforms[art] }}
      />
    </div>
  );
}

function TrailBrief({ game }: { game: GameState }) {
  const summary = game.lastSummary ? ` ${game.lastSummary}` : "";
  return (
    <div className="trail-brief">
      <h2>{game.currentEvent.title}</h2>
      <p>{game.currentEvent.text}{summary}</p>
    </div>
  );
}

function ActionPanel({ onChoose }: { onChoose: (action: ActionId) => void }) {
  return (
    <div className="terminal-box">
      <div className="prompt-line">CHOOSE YOUR NEXT MOVE.</div>
      <ol className="menu-list action-list">
        {ACTIONS.map((action, index) => (
          <li key={action.id}>
            <button aria-label={`${index + 1}. ${action.label}. ${action.hint}`} onClick={() => onChoose(action.id)}>
              <span>{index + 1}. {action.label.toUpperCase()}</span>
              <span className="choice-effect">{action.hint}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

const meterDetails: Record<ResourceKey, { label: string; goal: string }> = {
  gas: { label: "GAS", goal: "KEEP HIGH" },
  funds: { label: "CASH", goal: "KEEP HIGH" },
  evidence: { label: "PROOF", goal: "BUILD" },
  nerve: { label: "NERVE", goal: "KEEP HIGH" },
  heat: { label: "HEAT", goal: "KEEP LOW" }
};

function CaseMeters({ game }: { game: GameState }) {
  const meters: Array<{ key: ResourceKey; value: number }> = [
    { key: "gas", value: game.resources.gas },
    { key: "funds", value: game.resources.funds },
    { key: "evidence", value: game.resources.evidence },
    { key: "nerve", value: game.resources.nerve },
    { key: "heat", value: game.resources.heat }
  ];

  return (
    <div className="terminal-box meter-panel">
      <h2>TRAIL METERS</h2>
      {meters.map((meter) => (
        <MeterRow key={meter.key} resource={meter.key} value={meter.value} />
      ))}
    </div>
  );
}

function MeterRow({ resource, value }: { resource: ResourceKey; value: number }) {
  const details = meterDetails[resource];
  const band = resourceBand(value, resource);
  const severity = severityClass(band);
  const fill = resource === "heat" ? 100 - value : value;

  return (
    <div className="meter-row">
      <div className="meter-head">
        <span>{details.label}</span>
        <span className={severity}>{band} {value}</span>
      </div>
      <div className="meter-track" aria-hidden="true">
        <span className={severity} style={{ width: `${fill}%` }} />
      </div>
      <span className="meter-goal">{details.goal}</span>
    </div>
  );
}

function TrailLog({ game }: { game: GameState }) {
  return (
    <div className="terminal-box">
      <h2>CASE LOG</h2>
      {game.log.slice(0, 5).map((entry, index) => (
        <p key={`${entry.turn}-${index}`} className={`log-${entry.level}`}>
          DAY {entry.turn}: {entry.text}
        </p>
      ))}
    </div>
  );
}

function MenuButton({ number, label, onClick }: { number: number; label: string; onClick: () => void }) {
  return (
    <button className="menu-button" aria-label={`${number}. ${label}`} onClick={onClick}>
      {number}. {label}
    </button>
  );
}

type Severity = "good" | "warning" | "bad";

function severityClass(label: "GOOD" | "FAIR" | "LOW" | "BAD"): string {
  const severity: Severity = label === "GOOD" ? "good" : label === "FAIR" ? "warning" : "bad";
  return `severity-${severity}`;
}

function readableTitle(title: string): string {
  if (title.replace(/\s/g, "") === "BAMTRAIL") return "BAM Trail";
  return title.replace(/\s+/g, " ").trim();
}

function line() {
  return "------------------------------------------------------------";
}
