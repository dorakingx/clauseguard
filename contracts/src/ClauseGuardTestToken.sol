// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title ClauseGuardTestToken
/// @notice Plain fixed-supply ERC-20 used only for the ClauseGuard demo on testnets.
///         Test asset: no market resolution, no redemption, no value.
///         The whole supply is minted once to `holder`; there is no mint, burn, fee or rebase logic.
contract ClauseGuardTestToken is ERC20 {
    constructor(string memory name_, string memory symbol_, address holder, uint256 supply) ERC20(name_, symbol_) {
        _mint(holder, supply);
    }

    /// @dev Both demo tokens use 6 decimals so quote/base amounts share one unit.
    function decimals() public pure override returns (uint8) {
        return 6;
    }
}
