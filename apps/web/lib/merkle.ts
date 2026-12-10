import { concat, keccak256, toUtf8Bytes } from "ethers";

export function hashLeaf(value: string): string {
  return keccak256(toUtf8Bytes(value));
}

export function hashPair(a: string, b: string): string {
  const left = a.toLowerCase() <= b.toLowerCase() ? a : b;
  const right = a.toLowerCase() <= b.toLowerCase() ? b : a;
  return keccak256(concat([left, right]));
}

export function verifyMerkleProof(root: string, leaf: string, proof: string[]): boolean {
  let computed = leaf;
  for (const sibling of proof) {
    computed = hashPair(computed, sibling);
  }
  return computed.toLowerCase() === root.toLowerCase();
}

export function shortHash(value?: string | null, front = 10, back = 8): string {
  if (!value) return "—";
  if (value.length <= front + back + 1) return value;
  return `${value.slice(0, front)}…${value.slice(-back)}`;
}
