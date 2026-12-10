// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockBDT
 * @notice Sandbox-only settlement token with 2 decimals, mirroring BDT minor units.
 *
 * This token has no monetary value and is only deployed on the local/permissioned
 * development network. In production, the settlement asset would be a tokenised
 * deposit issued by a partner bank under Bangladesh Bank oversight.
 */
contract MockBDT is ERC20, Ownable {
    constructor() ERC20("BD Blockchain AnchorPay Sandbox BDT", "mBDT") Ownable(msg.sender) {}

    function decimals() public pure override returns (uint8) {
        return 2;
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    function burn(address from, uint256 amount) external onlyOwner {
        _burn(from, amount);
    }
}
