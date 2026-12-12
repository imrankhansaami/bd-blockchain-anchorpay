import type { SettlementProof } from "./types";
import { hashLeaf, hashPair } from "./merkle";

/**
 * A real keccak256 Merkle proof for the static GitHub Pages demo. The root and
 * proof path recompute in the browser; the chain anchor is simulated because
 * the static site has no RPC backend.
 */
const leaves = [
  hashLeaf("anchorpay-demo-payment-1042"),
  hashLeaf("anchorpay-demo-payment-1043"),
  hashLeaf("anchorpay-demo-payment-1044"),
  hashLeaf("anchorpay-demo-payment-1045"),
];

const left = hashPair(leaves[0], leaves[1]);
const right = hashPair(leaves[2], leaves[3]);
const root = hashPair(left, right);

export const staticDemoProof: SettlementProof = {
  settlement_id: "demo_settlement_1042",
  batch_id: "batch_demo_2026_12_12",
  merkle_root: root,
  leaf: leaves[2],
  proof: [leaves[3], left],
  contract_address: null,
  tx_hash: null,
  block_number: null,
  chain_mode: "simulated",
  verified_onchain: null,
  payment_id: "demo_payment_1044",
  amount_minor: 480_000,
  net_minor: 469_440,
  currency: "BDT",
  anchored_at: "2026-12-12T10:30:00Z",
};
