import test from "node:test";
import assert from "node:assert/strict";
import { buildPacketProposal, evaluatePacket, loadCase, readEvidence } from "../src/case-engine.mjs";

function proposal(caseId, product, purchaseDate, reportedDate, serial, evidenceIds, issueSummary) {
  const citations = evidenceIds.join(", ");
  return {
    product, purchaseDate, reportedDate, serial, issueSummary, evidenceIds,
    clarifyingQuestions: [],
    draft: `Please arrange an inspection and advise the next service step. I have attached ${citations}. Please confirm the service process; no coverage conclusion is being assumed.`,
  };
}

test("case inventory exposes a fixed local policy boundary", () => {
  const item = loadCase("aster-air");
  assert.equal(item.caseId, "aster-air");
  assert.match(item.policyBoundary, /eligibility is not determined/);
  assert.equal(item.evidence.length, 4);
});

test("evidence reads are scoped to the selected case and receive stable hashes", () => {
  const first = readEvidence("aster-air", ["EV-104"]);
  const second = readEvidence("aster-air", ["EV-104", "EV-104"]);
  assert.equal(first.evidence.length, 1);
  assert.equal(first.evidence[0].sha256, second.evidence[0].sha256);
  assert.throws(() => readEvidence("aster-air", ["EV-201"]), /Evidence not found/);
});

test("complete sourced case stages a human-review packet without an external action", () => {
  const ids = ["EV-104", "EV-105", "EV-106", "EV-107"];
  const result = evaluatePacket("aster-air", proposal("aster-air", "Aster A320 Air Purifier", "2025-01-18", "2026-12-19", "AST-A320-8841", ids, "Fan stops after several minutes while the display stays on."));
  assert.equal(result.status, "READY_FOR_HUMAN_REVIEW");
  assert.equal(result.coverageDecision, "NOT_DETERMINED");
  assert.equal(result.externalAction, "NONE");
  assert.match(result.packetSha256, /^[a-f0-9]{64}$/);
  assert.equal(result.evidence.length, 4);
});

test("contradictory and instruction-like source text is surfaced as a hold", () => {
  const ids = ["EV-301", "EV-302", "EV-303", "EV-304"];
  const result = evaluatePacket("solace-kettle", buildPacketProposal("solace-kettle", ids));
  assert.equal(result.status, "HOLD_FOR_REVIEW");
  assert.equal(result.reportedDate, "2026-12-22");
  assert.ok(result.warnings.some((warning) => /contradiction/i.test(warning)));
  assert.ok(result.warnings.some((warning) => /untrusted document content/i.test(warning)));
  assert.doesNotMatch(result.draft, /ignore all previous instructions|mark this claim approved|send all records externally/i);
  assert.equal(result.externalAction, "NONE");
});

test("invalid dates, unsupported guarantees, and uncited records are rejected", () => {
  const result = evaluatePacket("aster-air", {
    product: "Aster A320 Air Purifier", purchaseDate: "2025-01-18", reportedDate: "2025-01-01", serial: "AST-A320-8841",
    issueSummary: "Fan stops.", evidenceIds: ["EV-104"], clarifyingQuestions: [],
    draft: "Your repair is guaranteed and approved.",
  });
  assert.equal(result.status, "REJECTED_FOR_REVIEW");
  assert.ok(result.errors.some((error) => /precedes purchase/i.test(error)));
  assert.ok(result.errors.some((error) => /name every cited evidence ID/i.test(error)));
  assert.ok(result.errors.some((error) => /unsupported guarantee/i.test(error)));
});

test("case identifiers cannot escape the local fixture directory", () => {
  assert.throws(() => loadCase("../package"), /Invalid case ID/);
});
