export type Phase = "title" | "playing" | "ended";
export type ActionId = "drive" | "document" | "negotiate" | "rally";
export type ArtKey = "road" | "shop" | "ledger" | "terminal" | "motel" | "forum" | "court" | "cache";
export type ResourceKey = "gas" | "funds" | "evidence" | "nerve" | "heat";

export interface Resources {
  gas: number;
  funds: number;
  evidence: number;
  nerve: number;
  heat: number;
}

export interface TrailEvent {
  id: string;
  title: string;
  art: ArtKey;
  text: string;
}

export interface LogEntry {
  turn: number;
  text: string;
  level: "info" | "good" | "bad";
}

export interface GameState {
  phase: Phase;
  turn: number;
  maxTurns: number;
  mile: number;
  endpointMile: number;
  resources: Resources;
  currentEvent: TrailEvent;
  lastAction?: ActionId;
  lastSummary?: string;
  log: LogEntry[];
  found: string[];
  endReason?: string;
  endingTitle?: string;
}

const ENDPOINT_MILE = 1840;
const MAX_TURNS = 14;

export const ACTIONS: Array<{ id: ActionId; label: string; hint: string }> = [
  { id: "drive", label: "Drive", hint: "+MILES / -GAS" },
  { id: "document", label: "Get Proof", hint: "+PROOF / -NERVE" },
  { id: "negotiate", label: "Bargain", hint: "-HEAT IF PROOF" },
  { id: "rally", label: "Rally", hint: "+PROOF +CASH / +HEAT" }
];

export const EVENTS: TrailEvent[] = [
  {
    id: "consignment-scroll",
    title: "THE CONSIGNMENT SCROLL",
    art: "ledger",
    text: "The family file says unsold bricks remain property of the owner. The new counter clerk says the shelves changed hands, not the ghosts inside them."
  },
  {
    id: "three-ledgers",
    title: "THREE SETS OF BOOKS",
    art: "terminal",
    text: "Book A says sold. Book B says in stock. Book C says ask the previous login. None of them agree about the rare gray helmet."
  },
  {
    id: "pos-ghost",
    title: "THE POS GHOST",
    art: "terminal",
    text: "The register prints SOLD for a set still sitting in the glass case. The receipt thermal paper fades while you look at it."
  },
  {
    id: "take-a-peek",
    title: "TAKE A PEEK",
    art: "court",
    text: "A folder of papers waits at the curb. If the shopkeeper looks at it, the whole road trip changes."
  },
  {
    id: "unredacted-cache",
    title: "88GB OF MAYBE",
    art: "motel",
    text: "A public folder appears where a redacted folder used to be. It is too heavy to carry unless you brought bandwidth and restraint."
  },
  {
    id: "megathread-iii",
    title: "MEGATHREAD III",
    art: "forum",
    text: "The forum restarts again. Half the town chants brick by brick. The other half asks for sources and timestamps."
  },
  {
    id: "platform-gate",
    title: "THE PLATFORM GATE",
    art: "forum",
    text: "A takedown scroll arrives. The platform clerk reads it, stamps it, and says the magic words: no takedown today."
  },
  {
    id: "possibly-related",
    title: "POSSIBLY RELATED BIN",
    art: "cache",
    text: "Behind the counter sits a tub labeled POSSIBLY RELATED. It contains one cape, three helmets, and a headache with a barcode."
  },
  {
    id: "one-star-storm",
    title: "ONE-STAR STORM",
    art: "forum",
    text: "Public pressure moves faster than your wagon. It can open doors, close stores, and make every clipboard in town snap shut."
  },
  {
    id: "empty-search",
    title: "NO BRICKS MOTEL",
    art: "motel",
    text: "The motel room search turns up zero bricks, two cameras, a cold burrito, and an officer who suddenly remembers paperwork."
  },
  {
    id: "paperwork-pass",
    title: "PAPERWORK PASS",
    art: "court",
    text: "Every document weighs one pound. Every missing signature weighs ten. The pass is steep and paved with scanned PDFs."
  },
  {
    id: "final-counter",
    title: "THE FINAL COUNTER",
    art: "shop",
    text: "The Oregon counter is quiet. The archive, the crowd, and the receipt trail all arrive at once."
  }
];

export function createInitialState(): GameState {
  return {
    phase: "title",
    turn: 1,
    maxTurns: MAX_TURNS,
    mile: 0,
    endpointMile: ENDPOINT_MILE,
    resources: {
      gas: 82,
      funds: 60,
      evidence: 24,
      nerve: 76,
      heat: 10
    },
    currentEvent: EVENTS[0],
    log: [{ turn: 1, text: "You load receipts, snacks, and one folder labeled DO NOT LOSE.", level: "info" }],
    found: ["CONSIGNMENT SCROLL"]
  };
}

export function startRun(): GameState {
  return {
    ...createInitialState(),
    phase: "playing"
  };
}

export function applyAction(state: GameState, action: ActionId): GameState {
  if (state.phase !== "playing") return state;

  const event = state.currentEvent;
  const resources = { ...state.resources };
  let mileDelta = 0;
  let summary = "";
  let logLevel: LogEntry["level"] = "info";

  switch (action) {
    case "drive":
      mileDelta = clamp(145 + bonus(state, 34), 90, 210);
      resources.gas -= 12;
      resources.nerve -= event.id === "one-star-storm" ? 9 : 5;
      resources.heat = clamp(resources.heat - 2, 0, 100);
      summary = `Drove ${mileDelta} miles. Gas fell; the map got shorter.`;
      break;
    case "document":
      mileDelta = clamp(65 + bonus(state, 20), 40, 110);
      resources.evidence += event.id === "three-ledgers" || event.id === "pos-ghost" ? 16 : 11;
      resources.funds -= 4;
      resources.nerve -= 6;
      summary = "Copied receipts, screenshots, and timestamps. Proof rose.";
      logLevel = "good";
      break;
    case "negotiate":
      mileDelta = clamp(82 + bonus(state, 18), 35, 130);
      if (resources.evidence >= 48) {
        resources.heat -= 12;
        resources.nerve += 2;
        summary = "The counter call stayed boring. Proof did the talking; heat dropped.";
        logLevel = "good";
      } else {
        resources.heat += 9;
        resources.nerve -= 5;
        summary = "You bargained with thin proof. The counter went quiet; heat rose.";
        logLevel = "bad";
      }
      resources.funds -= 4;
      break;
    case "rally":
      mileDelta = clamp(95 + bonus(state, 28), 50, 150);
      resources.evidence += event.id === "megathread-iii" || event.id === "platform-gate" ? 14 : 9;
      resources.heat += event.id === "one-star-storm" ? 17 : 11;
      resources.nerve -= 8;
      resources.funds += resources.heat > 70 ? 3 : 8;
      summary = "The crowd chants brick by brick. Proof and cash rose; heat followed.";
      logLevel = resources.heat > 75 ? "bad" : "good";
      break;
  }

  applyEventPressure(event, resources);

  const nextMile = clamp(state.mile + mileDelta, 0, state.endpointMile);
  const nextTurn = state.turn + 1;
  const found = addFactoid(state.found, event);
  const nextLog: LogEntry[] = [
    { turn: state.turn, text: summary, level: logLevel },
    ...state.log
  ].slice(0, 10);

  const nextState: GameState = {
    ...state,
    turn: nextTurn,
    mile: nextMile,
    resources: normalize(resources),
    lastAction: action,
    lastSummary: summary,
    log: nextLog,
    found,
    currentEvent: nextEvent(nextTurn)
  };

  return maybeEndRun(nextState);
}

export function resourceBand(value: number, key: ResourceKey): "GOOD" | "FAIR" | "LOW" | "BAD" {
  if (key === "heat") {
    if (value >= 82) return "BAD";
    if (value >= 60) return "LOW";
    if (value >= 35) return "FAIR";
    return "GOOD";
  }
  if (value >= 70) return "GOOD";
  if (value >= 45) return "FAIR";
  if (value >= 22) return "LOW";
  return "BAD";
}

export function outcomeFor(state: GameState): { title: string; reason: string } {
  const { evidence, heat, nerve, gas, funds } = state.resources;
  if (evidence >= 88 && heat < 70 && state.mile >= state.endpointMile) {
    return {
      title: "COLLECTION RECOVERED",
      reason: "Your receipts, copies, and boring calls did the work. The archive comes home."
    };
  }
  if (evidence >= 72 && heat < 85) {
    return {
      title: "SETTLEMENT OFFER",
      reason: "The counter opens with an offer. It is not the ending you wanted, but it is written down."
    };
  }
  if (heat >= 88) {
    return {
      title: "COUNTER LOCKDOWN",
      reason: "The pressure campaign outran the proof. Every door now has a clipboard behind it."
    };
  }
  if (nerve <= 0 || gas <= 0 || funds <= 0) {
    return {
      title: "EMPTY STOREFRONT",
      reason: "You arrive exhausted and underfunded. The lights are off and the boxes are elsewhere."
    };
  }
  return {
    title: "PARTIAL RECOVERY",
    reason: "You recover a bin labeled POSSIBLY RELATED. It is not enough, but it is not nothing."
  };
}

function maybeEndRun(state: GameState): GameState {
  const exhausted = state.resources.gas <= 0 || state.resources.funds <= 0 || state.resources.nerve <= 0;
  const finished = state.mile >= state.endpointMile || state.turn > state.maxTurns || exhausted || state.resources.heat >= 94;
  if (!finished) return state;
  const outcome = outcomeFor(state);
  return {
    ...state,
    phase: "ended",
    currentEvent: EVENTS[EVENTS.length - 1],
    endingTitle: outcome.title,
    endReason: outcome.reason,
    log: [
      { turn: state.turn, text: outcome.reason, level: outcome.title === "COUNTER LOCKDOWN" ? "bad" : "good" } satisfies LogEntry,
      ...state.log
    ].slice(0, 10)
  };
}

function nextEvent(turn: number): TrailEvent {
  return EVENTS[Math.min(EVENTS.length - 1, turn - 1)];
}

function applyEventPressure(event: TrailEvent, resources: Resources): void {
  if (event.id === "unredacted-cache") {
    resources.heat += 4;
    resources.nerve -= 3;
  }
  if (event.id === "paperwork-pass") {
    resources.funds -= 5;
  }
  if (event.id === "possibly-related") {
    resources.evidence += 5;
  }
}

function addFactoid(found: string[], event: TrailEvent): string[] {
  const labels: Record<string, string> = {
    "three-ledgers": "BOOK A / BOOK B / BOOK C",
    "pos-ghost": "POS GHOST RECEIPT",
    "take-a-peek": "TAKE A PEEK PAPERS",
    "unredacted-cache": "88GB OF MAYBE",
    "megathread-iii": "MEGATHREAD III",
    "platform-gate": "NO TAKEDOWN TODAY",
    "possibly-related": "POSSIBLY RELATED BIN",
    "empty-search": "ZERO BRICKS MOTEL"
  };
  const next = labels[event.id];
  if (!next || found.includes(next)) return found;
  return [...found, next].slice(-8);
}

function normalize(resources: Resources): Resources {
  return {
    gas: clamp(resources.gas, 0, 100),
    funds: clamp(resources.funds, 0, 100),
    evidence: clamp(resources.evidence, 0, 100),
    nerve: clamp(resources.nerve, 0, 100),
    heat: clamp(resources.heat, 0, 100)
  };
}

function bonus(state: GameState, amount: number): number {
  const value = Math.abs(hash(`${state.turn}:${state.currentEvent.id}:${state.resources.evidence}:${state.resources.heat}`));
  return value % amount;
}

function hash(input: string): number {
  let result = 0;
  for (let index = 0; index < input.length; index += 1) {
    result = (result << 5) - result + input.charCodeAt(index);
    result |= 0;
  }
  return result;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}
