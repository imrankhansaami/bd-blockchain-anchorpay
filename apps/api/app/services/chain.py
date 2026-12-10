from __future__ import annotations

import json
from pathlib import Path
from uuid import uuid4

from eth_account import Account
from eth_utils import keccak, to_hex
from web3 import Web3

from app.config import settings


def _simulated_tx(label: str) -> str:
    return to_hex(keccak(text=f"{label}:{uuid4()}"))


class ChainService:
    """Adapter for the permissioned settlement registry and escrow contracts.

    In `simulated` mode the API returns deterministic-looking proof anchors without
    touching a chain, which keeps local development and tests fast. In `rpc` mode
    it signs transactions with the configured operator key against Besu or a local
    Hardhat node.
    """

    def __init__(self) -> None:
        self.mode = settings.chain_mode.lower()
        self.rpc_url = settings.chain_rpc_url
        self.deployment = self._load_deployment()
        self.w3 = Web3(Web3.HTTPProvider(self.rpc_url, request_kwargs={"timeout": 4}))
        self.account = (
            Account.from_key(settings.chain_operator_private_key) if settings.chain_operator_private_key else None
        )
        self.registry = None
        self.escrow = None
        self.token = None
        self.actors: dict = {}
        if self.deployment:
            contracts = self.deployment.get("contracts", {})
            self.actors = self.deployment.get("actors", {})
            try:
                registry = contracts.get("settlementRegistry", {})
                if registry.get("address"):
                    self.registry = self.w3.eth.contract(
                        address=Web3.to_checksum_address(registry["address"]),
                        abi=registry["abi"],
                    )
                escrow = contracts.get("marketplaceEscrow", {})
                if escrow.get("address"):
                    self.escrow = self.w3.eth.contract(
                        address=Web3.to_checksum_address(escrow["address"]),
                        abi=escrow["abi"],
                    )
                token = contracts.get("mockBdt", {})
                if token.get("address"):
                    self.token = self.w3.eth.contract(
                        address=Web3.to_checksum_address(token["address"]),
                        abi=token["abi"],
                    )
            except Exception:  # noqa: BLE001
                self.registry = None
                self.escrow = None
                self.token = None

    def _load_deployment(self) -> dict | None:
        path = Path(settings.chain_deployment_file)
        if not path.is_absolute():
            path = Path(__file__).resolve().parents[2] / path
        if not path.exists():
            return None
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            return None

    def _rpc_ready(self) -> bool:
        return self.mode == "rpc" and self.registry is not None

    def _connected(self) -> bool:
        try:
            return bool(self.w3.is_connected())
        except Exception:  # noqa: BLE001
            return False

    def health(self) -> dict:
        if self.mode != "rpc":
            return {
                "mode": "simulated",
                "healthy": True,
                "chain_id": settings.chain_id,
                "block_number": None,
                "registry_address": None,
                "anchored_batches": None,
                "message": "Simulated anchors. Set CHAIN_MODE=rpc and start Hardhat/Besu to anchor on-chain.",
            }
        if not self._connected():
            return {
                "mode": "rpc",
                "healthy": False,
                "chain_id": settings.chain_id,
                "block_number": None,
                "registry_address": self.registry.address if self.registry else None,
                "anchored_batches": None,
                "message": f"RPC not reachable at {self.rpc_url}",
            }
        try:
            block_number = self.w3.eth.block_number
            chain_id = self.w3.eth.chain_id
            batches = int(self.registry.functions.batchCount().call()) if self.registry else None
            return {
                "mode": "rpc",
                "healthy": True,
                "chain_id": chain_id,
                "block_number": block_number,
                "registry_address": self.registry.address if self.registry else None,
                "anchored_batches": batches,
                "message": "Connected to permissioned settlement chain",
            }
        except Exception as exc:  # noqa: BLE001
            return {
                "mode": "rpc",
                "healthy": False,
                "chain_id": settings.chain_id,
                "block_number": None,
                "registry_address": self.registry.address if self.registry else None,
                "anchored_batches": None,
                "message": f"RPC error: {exc}",
            }

    def _send(self, fn, *, value: int = 0) -> dict:
        if self.account is None:
            raise RuntimeError("CHAIN_OPERATOR_PRIVATE_KEY is not configured")
        tx = fn.build_transaction(
            {
                "from": self.account.address,
                "nonce": self.w3.eth.get_transaction_count(self.account.address),
                "chainId": settings.chain_id,
                "gasPrice": self.w3.eth.gas_price,
                "value": value,
            }
        )
        tx["gas"] = int(self.w3.eth.estimate_gas(tx) * 1.2)
        signed = self.account.sign_transaction(tx)
        raw = getattr(signed, "raw_transaction", None) or signed.rawTransaction
        tx_hash = self.w3.eth.send_raw_transaction(raw)
        receipt = self.w3.eth.wait_for_transaction_receipt(tx_hash, timeout=120, poll_latency=0.5)
        if receipt.status != 1:
            raise RuntimeError(f"transaction reverted: {tx_hash.hex()}")
        return {
            "tx_hash": tx_hash.hex(),
            "block_number": int(receipt.blockNumber),
        }

    def anchor_batch(
        self,
        *,
        batch_id: str,
        merkle_root: str,
        total_net_minor: int,
        item_count: int,
        currency: str,
        metadata_uri: str,
    ) -> dict:
        if self.mode != "rpc":
            return {
                "mode": "simulated",
                "tx_hash": _simulated_tx(f"anchor:{batch_id}:{merkle_root}"),
                "block_number": None,
                "message": "Anchored in simulated mode",
            }
        if not self._connected() or self.registry is None:
            return {
                "mode": "error",
                "tx_hash": None,
                "block_number": None,
                "message": "Settlement chain is not reachable",
            }
        try:
            batch_bytes = Web3.to_bytes(hexstr=batch_id)
            root_bytes = Web3.to_bytes(hexstr=merkle_root)
            if self.registry.functions.hasAnchor(batch_bytes).call():
                return {
                    "mode": "rpc",
                    "tx_hash": None,
                    "block_number": None,
                    "message": "Batch is already anchored",
                }
            fn = self.registry.functions.anchorSettlement(
                batch_bytes,
                root_bytes,
                int(total_net_minor),
                int(item_count),
                currency,
                metadata_uri,
            )
            result = self._send(fn)
            return {
                "mode": "rpc",
                "tx_hash": result["tx_hash"],
                "block_number": result["block_number"],
                "message": "Anchored on permissioned chain",
            }
        except Exception as exc:  # noqa: BLE001
            return {
                "mode": "error",
                "tx_hash": None,
                "block_number": None,
                "message": str(exc),
            }

    def verify_onchain(self, batch_id: str, leaf: str, proof: list[str]) -> bool | None:
        if not self._rpc_ready() or not self._connected():
            return None
        try:
            return bool(
                self.registry.functions.verify(
                    Web3.to_bytes(hexstr=batch_id),
                    Web3.to_bytes(hexstr=leaf),
                    [Web3.to_bytes(hexstr=item) for item in proof],
                ).call()
            )
        except Exception:  # noqa: BLE001
            return None

    def get_anchor(self, batch_id: str) -> dict | None:
        if not self._rpc_ready() or not self._connected():
            return None
        try:
            result = self.registry.functions.getAnchor(Web3.to_bytes(hexstr=batch_id)).call()
            return {
                "batch_id": "0x" + result[0].hex(),
                "merkle_root": "0x" + result[1].hex(),
                "total_net_minor": int(result[2]),
                "item_count": int(result[3]),
                "settled_at": int(result[4]),
                "operator": result[5],
                "currency": result[6],
                "metadata_uri": result[7],
                "revoked": bool(result[8]),
            }
        except Exception:  # noqa: BLE001
            return None

    # ---------- Escrow ----------

    def _ensure_allowance(self, amount: int) -> None:
        if self.escrow is None or self.token is None or self.account is None:
            raise RuntimeError("Escrow contracts or operator key are not configured")
        allowance = int(self.token.functions.allowance(self.account.address, self.escrow.address).call())
        if allowance >= amount:
            return
        approve = self.token.functions.approve(self.escrow.address, 2**256 - 1)
        self._send(approve)

    def create_escrow(
        self,
        *,
        order_id: str,
        seller_address: str,
        amount_minor: int,
        fee_minor: int,
        release_after: int,
        metadata_uri: str,
    ) -> dict:
        if self.mode != "rpc":
            return {
                "mode": "simulated",
                "tx_hash": _simulated_tx(f"escrow:{order_id}"),
                "block_number": None,
                "message": "Escrow recorded in simulated mode",
            }
        if not self._connected() or self.escrow is None:
            return {
                "mode": "error",
                "tx_hash": None,
                "block_number": None,
                "message": "Escrow contract is not reachable",
            }
        try:
            self._ensure_allowance(amount_minor + fee_minor)
            fn = self.escrow.functions.createEscrow(
                Web3.to_bytes(hexstr=order_id),
                Web3.to_checksum_address(seller_address),
                int(amount_minor),
                int(fee_minor),
                int(release_after),
                metadata_uri,
            )
            result = self._send(fn)
            return {
                "mode": "rpc",
                "tx_hash": result["tx_hash"],
                "block_number": result["block_number"],
                "message": "Escrow funded on permissioned chain",
            }
        except Exception as exc:  # noqa: BLE001
            return {
                "mode": "error",
                "tx_hash": None,
                "block_number": None,
                "message": str(exc),
            }

    def _escrow_action(self, action: str, order_id: str, *args) -> dict:
        if self.mode != "rpc":
            return {
                "mode": "simulated",
                "tx_hash": _simulated_tx(f"{action}:{order_id}"),
                "block_number": None,
                "message": f"Escrow {action} recorded in simulated mode",
            }
        if not self._connected() or self.escrow is None:
            return {
                "mode": "error",
                "tx_hash": None,
                "block_number": None,
                "message": "Escrow contract is not reachable",
            }
        try:
            fn = getattr(self.escrow.functions, action)(Web3.to_bytes(hexstr=order_id), *args)
            result = self._send(fn)
            return {
                "mode": "rpc",
                "tx_hash": result["tx_hash"],
                "block_number": result["block_number"],
                "message": f"Escrow {action} confirmed on-chain",
            }
        except Exception as exc:  # noqa: BLE001
            return {
                "mode": "error",
                "tx_hash": None,
                "block_number": None,
                "message": str(exc),
            }

    def release_escrow(self, order_id: str) -> dict:
        return self._escrow_action("release", order_id)

    def refund_escrow(self, order_id: str) -> dict:
        return self._escrow_action("refund", order_id)

    def dispute_escrow(self, order_id: str, reason: str) -> dict:
        return self._escrow_action("dispute", order_id, reason)

    def resolve_escrow(self, order_id: str, release_to_seller: bool) -> dict:
        return self._escrow_action("resolve", order_id, release_to_seller)

    def seller_address(self) -> str | None:
        return self.actors.get("seller")


chain = ChainService()
