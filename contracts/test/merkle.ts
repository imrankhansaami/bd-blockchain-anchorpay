import { ethers } from "ethers";

export function hashLeaf(value: string): string {
  return ethers.keccak256(ethers.toUtf8Bytes(value));
}

function hashPair(a: string, b: string): string {
  const [left, right] = a.toLowerCase() <= b.toLowerCase() ? [a, b] : [b, a];
  return ethers.keccak256(ethers.concat([left, right]));
}

export class MerkleTree {
  leaves: string[];
  layers: string[][];

  constructor(values: string[]) {
    this.leaves = values.map(hashLeaf);
    this.layers = [this.leaves];
    let current = this.leaves;
    while (current.length > 1) {
      const next: string[] = [];
      for (let i = 0; i < current.length; i += 2) {
        if (i + 1 === current.length) {
          next.push(current[i]);
        } else {
          next.push(hashPair(current[i], current[i + 1]));
        }
      }
      this.layers.push(next);
      current = next;
    }
  }

  get root(): string {
    return this.layers[this.layers.length - 1][0];
  }

  proof(index: number): string[] {
    const proof: string[] = [];
    let idx = index;
    for (let layer = 0; layer < this.layers.length - 1; layer++) {
      const current = this.layers[layer];
      const pairIndex = idx % 2 === 0 ? idx + 1 : idx - 1;
      if (pairIndex < current.length) {
        proof.push(current[pairIndex]);
      }
      idx = Math.floor(idx / 2);
    }
    return proof;
  }
}
