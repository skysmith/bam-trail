import { describe, expect, it } from "vitest";
import { applyAction, createInitialState, outcomeFor, resourceBand, startRun } from "../src/gameLogic";

describe("BAM Trail game rules", () => {
  it("starts a single-player run with the consignment scroll", () => {
    const state = startRun();

    expect(state.phase).toBe("playing");
    expect(state.currentEvent.id).toBe("consignment-scroll");
    expect(state.found).toContain("CONSIGNMENT SCROLL");
  });

  it("getting proof raises evidence and advances the route", () => {
    const state = startRun();
    const next = applyAction(state, "document");

    expect(next.resources.evidence).toBeGreaterThan(state.resources.evidence);
    expect(next.mile).toBeGreaterThan(state.mile);
    expect(next.turn).toBe(2);
  });

  it("rallying raises proof, cash, and heat", () => {
    const state = startRun();
    const next = applyAction(state, "rally");

    expect(next.resources.evidence).toBeGreaterThan(state.resources.evidence);
    expect(next.resources.funds).toBeGreaterThan(state.resources.funds);
    expect(next.resources.heat).toBeGreaterThan(state.resources.heat);
  });

  it("bargaining needs proof before it lowers heat", () => {
    const thinFile = startRun();
    const badCall = applyAction(thinFile, "negotiate");

    const strongFile = {
      ...startRun(),
      resources: {
        ...startRun().resources,
        evidence: 55,
        heat: 55
      }
    };
    const goodCall = applyAction(strongFile, "negotiate");

    expect(badCall.resources.heat).toBeGreaterThan(thinFile.resources.heat);
    expect(goodCall.resources.heat).toBeLessThan(strongFile.resources.heat);
  });

  it("strong proof and low heat produce the best ending", () => {
    const state = {
      ...createInitialState(),
      mile: 1840,
      resources: {
        gas: 50,
        funds: 50,
        evidence: 92,
        nerve: 50,
        heat: 44
      }
    };

    expect(outcomeFor(state).title).toBe("COLLECTION RECOVERED");
  });

  it("high heat produces counter lockdown", () => {
    const state = {
      ...createInitialState(),
      resources: {
        gas: 50,
        funds: 50,
        evidence: 60,
        nerve: 50,
        heat: 92
      }
    };

    expect(outcomeFor(state).title).toBe("COUNTER LOCKDOWN");
    expect(resourceBand(92, "heat")).toBe("BAD");
  });
});
