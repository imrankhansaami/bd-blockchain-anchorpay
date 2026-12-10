"use client";

import Link from "next/link";
import { ArrowUpRight, Check, CircleAlert, ShieldCheck } from "lucide-react";
import type { SettlementProof } from "@/lib/types";
import { verifyMerkleProof } from "@/lib/merkle";
import { formatMoney, formatDateTime, truncateMiddle } from "@/lib/format";
import { CopyButton } from "@/components/copy-button";
import { Lottie } from "@/components/lottie";
import { assetPath } from "@/lib/base-path";
import { cn } from "@/lib/utils";

export function ProofView({ proof }: { proof: SettlementProof }) {
  const browserVerified = verifyMerkleProof(proof.merkle_root, proof.leaf, proof.proof);
  const onChain =
    proof.verified_onchain === true
      ? "verified"
      : proof.verified_onchain === false
        ? "failed"
        : "unavailable";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-base-200 bg-base-100/60 p-3">
        <Lottie
          src={assetPath("/animations/proof-verified.lottie")}
          label="Proof verified"
          className="h-14 w-14 shrink-0"
          fallback={
            <span className="grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-6 w-6" />
            </span>
          }
        />
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "badge badge-sm gap-1.5 border-0",
              browserVerified ? "badge-success" : "badge-error",
            )}
          >
            {browserVerified ? <Check className="h-3 w-3" /> : <CircleAlert className="h-3 w-3" />}
            {browserVerified ? "Verified in your browser" : "Proof mismatch"}
          </span>
          <span
            className={cn(
              "badge badge-sm gap-1.5 border-0",
              onChain === "verified"
                ? "badge-success"
                : onChain === "failed"
                  ? "badge-error"
                  : "badge-ghost",
            )}
          >
            <ShieldCheck className="h-3 w-3" />
            {onChain === "verified"
              ? "On-chain verified"
              : onChain === "failed"
                ? "On-chain mismatch"
                : proof.chain_mode === "simulated"
                  ? "Simulated anchor"
                  : "On-chain check unavailable"}
          </span>
          <span className="badge badge-ghost badge-sm border-0">
            {proof.chain_mode === "rpc" ? "Permissioned chain" : "Simulated"}
          </span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {[
          ["Batch ID", truncateMiddle(proof.batch_id, 14, 10)],
          ["Payment", truncateMiddle(proof.payment_id, 10, 6)],
          ["Gross", formatMoney(proof.amount_minor, proof.currency)],
          ["Net settled", formatMoney(proof.net_minor, proof.currency)],
          ["Block", proof.block_number ? String(proof.block_number) : "—"],
          ["Anchored", formatDateTime(proof.anchored_at)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-base-200 p-2.5">
            <p className="text-[9px] uppercase tracking-wider text-base-content/35">{label}</p>
            <p className="mono mt-0.5 truncate text-[10.5px]">{value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-ink p-4 text-white">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-medium uppercase tracking-wider text-white/40">
            Merkle root
          </p>
          <CopyButton value={proof.merkle_root} label="Copy root" className="text-white/60 hover:text-white" />
        </div>
        <p className="mono mt-2 break-all text-[10.5px] text-emerald-200/80">{proof.merkle_root}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div>
            <p className="text-[9px] uppercase tracking-wider text-white/30">Leaf</p>
            <p className="mono mt-1 break-all text-[9.5px] text-white/55">{proof.leaf}</p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-wider text-white/30">Tx hash</p>
            <p className="mono mt-1 break-all text-[9.5px] text-white/55">
              {proof.tx_hash ?? "Simulated — no transaction"}
            </p>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-medium uppercase tracking-wider text-base-content/35">
            Proof path ({proof.proof.length} nodes)
          </p>
          <span className="text-[9.5px] text-base-content/35">sorted-pair keccak256</span>
        </div>
        <div className="mt-2 space-y-1">
          {proof.proof.map((node, index) => (
            <div
              key={node}
              className="flex items-center gap-2 rounded-lg border border-base-200 px-2.5 py-1.5"
            >
              <span className="mono text-[9px] text-base-content/30">{index + 1}</span>
              <span className="mono truncate text-[9.5px] text-base-content/60">{node}</span>
            </div>
          ))}
          {proof.proof.length === 0 ? (
            <p className="rounded-lg border border-base-200 px-2.5 py-2 text-[10.5px] text-base-content/40">
              Single-item batch — the leaf is the root.
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200/50 p-3">
        <p className="text-[10px] text-base-content/45">
          Anyone with the proof can recompute the root. Customer data stays off-chain.
        </p>
        <Link
          href={`/verify?settlement=${proof.settlement_id}&payment=${proof.payment_id}`}
          className="inline-flex items-center gap-1 text-[10.5px] font-medium text-teal-700"
        >
          Open public verifier <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
