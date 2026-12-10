"use client";

import dynamic from "next/dynamic";

const ProofLattice = dynamic(() => import("@/components/motion/proof-lattice"), {
  ssr: false,
  loading: () => null,
});

export function LazyProofLattice({ className }: { className?: string }) {
  return <ProofLattice className={className} />;
}
