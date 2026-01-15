// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Script} from "forge-std/Script.sol";
import {BettingGame} from "../src/BettingGame.sol";

/**
 * Deploy BettingGame contract to Base Sepolia:
 * forge script DeployBettingGame --rpc-url "https://sepolia.base.org" --account dev --sender $SENDER --broadcast -vvvv --verify --verifier-url "https://api-sepolia.basescan.org/api" --etherscan-api-key $BASESCAN_API_KEY
 */
contract DeployBettingGame is Script {
    function run() public {
        vm.startBroadcast();

        new BettingGame();

        vm.stopBroadcast();
    }
}
