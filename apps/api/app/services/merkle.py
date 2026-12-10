from __future__ import annotations

from eth_utils import keccak, to_hex

ZERO_HASH = "0x" + "00" * 32


def leaf_hash(value: str) -> str:
    return to_hex(keccak(text=value))


def canonical_leaf(
    payment_id: str,
    merchant_id: str,
    gross_minor: int,
    fee_minor: int,
    net_minor: int,
    currency: str,
) -> str:
    payload = f"{payment_id}|{merchant_id}|{gross_minor}|{fee_minor}|{net_minor}|{currency}"
    return leaf_hash(payload)


def _hash_pair(a: str, b: str) -> str:
    a_bytes = bytes.fromhex(a.removeprefix("0x"))
    b_bytes = bytes.fromhex(b.removeprefix("0x"))
    left, right = (a_bytes, b_bytes) if a_bytes <= b_bytes else (b_bytes, a_bytes)
    return to_hex(keccak(left + right))


def build_layers(leaves: list[str]) -> list[list[str]]:
    if not leaves:
        return [[ZERO_HASH]]
    layers: list[list[str]] = [list(leaves)]
    current = list(leaves)
    while len(current) > 1:
        next_layer: list[str] = []
        for index in range(0, len(current), 2):
            if index + 1 == len(current):
                next_layer.append(current[index])
            else:
                next_layer.append(_hash_pair(current[index], current[index + 1]))
        layers.append(next_layer)
        current = next_layer
    return layers


def merkle_root(leaves: list[str]) -> str:
    return build_layers(leaves)[-1][0]


def merkle_proof(leaves: list[str], index: int) -> list[str]:
    layers = build_layers(leaves)
    proof: list[str] = []
    cursor = index
    for layer in layers[:-1]:
        sibling = cursor + 1 if cursor % 2 == 0 else cursor - 1
        if sibling < len(layer):
            proof.append(layer[sibling])
        cursor //= 2
    return proof


def verify_proof(root: str, leaf: str, proof: list[str]) -> bool:
    computed = leaf
    for sibling in proof:
        computed = _hash_pair(computed, sibling)
    return computed.lower() == root.lower()
