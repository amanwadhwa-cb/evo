// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Test, console} from "forge-std/Test.sol";
import {BettingGame} from "../src/BettingGame.sol";

contract BettingGameTest is Test {
    BettingGame public game;
    
    address playerA = address(0x1);
    address playerB = address(0x2);
    
    function setUp() public {
        game = new BettingGame();
        
        // Fund players
        vm.deal(playerA, 100 ether);
        vm.deal(playerB, 100 ether);
    }

    // ============ Create Game Tests ============

    function test_CreateGame() public {
        vm.prank(playerA);
        uint256 gameId = game.createGame{value: 10 ether}();
        
        assertEq(gameId, 0);
        assertEq(game.totalGames(), 1);
        
        (
            address pA, address pB, 
            uint256 stakeA, uint256 stakeB,
            BettingGame.GameState state,
            address winner,
        ) = game.getGame(gameId);
        
        assertEq(pA, playerA);
        assertEq(pB, address(0));
        assertEq(stakeA, 10 ether);
        assertEq(stakeB, 0);
        assertEq(uint8(state), uint8(BettingGame.GameState.Open));
        assertEq(winner, address(0));
    }

    function test_CreateGame_RevertZeroStake() public {
        vm.prank(playerA);
        vm.expectRevert(BettingGame.StakeTooLow.selector);
        game.createGame{value: 0}();
    }

    // ============ Join Game Tests ============

    function test_JoinGame_ResolvesImmediately() public {
        vm.prank(playerA);
        uint256 gameId = game.createGame{value: 10 ether}();
        
        uint256 balanceABefore = playerA.balance;
        uint256 balanceBBefore = playerB.balance;
        
        vm.prank(playerB);
        game.joinGame{value: 90 ether}(gameId);
        
        (
            , address pB, 
            , uint256 stakeB,
            BettingGame.GameState state,
            address winner,
        ) = game.getGame(gameId);
        
        assertEq(pB, playerB);
        assertEq(stakeB, 90 ether);
        assertEq(uint8(state), uint8(BettingGame.GameState.Resolved));
        assertTrue(winner == playerA || winner == playerB);
        
        // Winner should have received 100 ETH (total pot)
        if (winner == playerA) {
            assertEq(playerA.balance, balanceABefore + 100 ether);
        } else {
            assertEq(playerB.balance, balanceBBefore + 100 ether - 90 ether); // balance - stake + winnings if won
        }
    }

    function test_JoinGame_RevertAfterDeadline() public {
        vm.prank(playerA);
        uint256 gameId = game.createGame{value: 10 ether}();
        
        // Warp past deadline
        vm.warp(block.timestamp + 2 hours);
        
        vm.prank(playerB);
        vm.expectRevert(abi.encodeWithSelector(BettingGame.DeadlinePassed.selector, gameId));
        game.joinGame{value: 90 ether}(gameId);
    }

    function test_JoinGame_RevertZeroStake() public {
        vm.prank(playerA);
        uint256 gameId = game.createGame{value: 10 ether}();
        
        vm.prank(playerB);
        vm.expectRevert(BettingGame.StakeTooLow.selector);
        game.joinGame{value: 0}(gameId);
    }

    // ============ Win Probability Tests ============

    function test_WinProbabilities() public {
        vm.prank(playerA);
        uint256 gameId = game.createGame{value: 10 ether}();
        
        // Check probabilities if B would stake 90 ETH
        (uint256 probA, uint256 probB) = game.getWinProbabilities(gameId, 90 ether);
        
        // 10 ETH / 100 ETH = 10% = 1000 basis points
        assertEq(probA, 1000);
        assertEq(probB, 9000);
    }

    function test_WinProbabilities_EqualStakes() public {
        vm.prank(playerA);
        uint256 gameId = game.createGame{value: 50 ether}();
        
        (uint256 probA, uint256 probB) = game.getWinProbabilities(gameId, 50 ether);
        
        assertEq(probA, 5000);
        assertEq(probB, 5000);
    }

    // ============ Cancel Game Tests ============

    function test_CancelGame() public {
        vm.prank(playerA);
        uint256 gameId = game.createGame{value: 10 ether}();
        
        uint256 balanceBefore = playerA.balance;
        
        // Warp past deadline
        vm.warp(block.timestamp + 2 hours);
        
        vm.prank(playerA);
        game.cancelGame(gameId);
        
        (, , , , BettingGame.GameState state, ,) = game.getGame(gameId);
        assertEq(uint8(state), uint8(BettingGame.GameState.Resolved));
        assertEq(playerA.balance, balanceBefore + 10 ether);
    }

    function test_CancelGame_RevertBeforeDeadline() public {
        vm.prank(playerA);
        uint256 gameId = game.createGame{value: 10 ether}();
        
        vm.prank(playerA);
        vm.expectRevert(abi.encodeWithSelector(BettingGame.DeadlineNotPassed.selector, gameId));
        game.cancelGame(gameId);
    }

    function test_CancelGame_RevertNotPlayerA() public {
        vm.prank(playerA);
        uint256 gameId = game.createGame{value: 10 ether}();
        
        vm.warp(block.timestamp + 2 hours);
        
        vm.prank(playerB);
        vm.expectRevert(abi.encodeWithSelector(BettingGame.NotPlayerA.selector, gameId, playerB));
        game.cancelGame(gameId);
    }

    // ============ Open Games Test ============

    function test_GetOpenGames() public {
        // Create multiple games
        vm.prank(playerA);
        game.createGame{value: 10 ether}();
        
        vm.prank(playerA);
        game.createGame{value: 20 ether}();
        
        // Join first game (resolves it)
        vm.prank(playerB);
        game.joinGame{value: 10 ether}(0);
        
        // Get open games
        (uint256[] memory gameIds, uint256 count) = game.getOpenGames(0, 10);
        
        assertEq(count, 1);
        assertEq(gameIds[0], 1); // Only game 1 is open
    }

    // ============ Randomness Distribution Test ============
    
    function test_RandomnessDistribution() public {
        // Run multiple games to verify randomness is working
        uint256 playerAWins = 0;
        uint256 totalGames = 100;
        
        for (uint256 i = 0; i < totalGames; i++) {
            // Fresh players for each game
            address pA = address(uint160(0x1000 + i));
            address pB = address(uint160(0x2000 + i));
            vm.deal(pA, 100 ether);
            vm.deal(pB, 100 ether);
            
            vm.prank(pA);
            uint256 gameId = game.createGame{value: 50 ether}();
            
            // Change block state for randomness
            vm.roll(block.number + 1);
            vm.warp(block.timestamp + 1);
            
            vm.prank(pB);
            game.joinGame{value: 50 ether}(gameId);
            
            (, , , , , address winner,) = game.getGame(gameId);
            if (winner == pA) playerAWins++;
        }
        
        // With 50/50 odds, expect roughly 50% wins (allow 20% variance for randomness)
        assertTrue(playerAWins >= 30 && playerAWins <= 70, "Randomness distribution seems off");
    }
}
