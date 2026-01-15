// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

/// @title BettingGame - Zero Expected Value 1v1 Betting Game
/// @notice A betting game where win probability equals stake proportion
/// @dev Winner is determined instantly when second player joins using block-based randomness
contract BettingGame {
    // ============ Enums ============

    enum GameState {
        Open,       // Waiting for Player B to join
        Resolved    // Game finished, winner determined
    }

    // ============ Structs ============

    struct Game {
        address playerA;
        address playerB;
        uint256 stakeA;
        uint256 stakeB;
        uint48 createdAt;
        uint48 deadline;
        GameState state;
        address winner;
    }

    // ============ Storage ============

    Game[] public games;

    // Configurable timeout for joining
    uint48 public constant JOIN_TIMEOUT = 1 hours;

    // Precision for probability calculations (basis points)
    uint256 public constant PRECISION = 10000;

    // ============ Events ============

    event GameCreated(uint256 indexed gameId, address indexed playerA, uint256 stake, uint48 deadline);
    event GameResolved(uint256 indexed gameId, address indexed winner, uint256 totalPot, uint256 winningRoll, uint256 threshold);
    event GameCancelled(uint256 indexed gameId, address indexed playerA, uint256 refundAmount);

    // ============ Errors ============

    error GameDoesNotExist(uint256 gameId);
    error InvalidGameState(uint256 gameId, GameState expected, GameState actual);
    error StakeTooLow();
    error DeadlinePassed(uint256 gameId);
    error DeadlineNotPassed(uint256 gameId);
    error NotPlayerA(uint256 gameId, address sender);
    error TransferFailed();

    // ============ Modifiers ============

    modifier gameExists(uint256 gameId) {
        if (gameId >= games.length) revert GameDoesNotExist(gameId);
        _;
    }

    modifier inState(uint256 gameId, GameState expected) {
        if (games[gameId].state != expected) {
            revert InvalidGameState(gameId, expected, games[gameId].state);
        }
        _;
    }

    // ============ External Functions ============

    /// @notice Create a new game with a stake
    /// @return gameId The ID of the newly created game
    function createGame() external payable returns (uint256 gameId) {
        if (msg.value == 0) revert StakeTooLow();

        gameId = games.length;
        uint48 deadline = uint48(block.timestamp) + JOIN_TIMEOUT;

        games.push(Game({
            playerA: msg.sender,
            playerB: address(0),
            stakeA: msg.value,
            stakeB: 0,
            createdAt: uint48(block.timestamp),
            deadline: deadline,
            state: GameState.Open,
            winner: address(0)
        }));

        emit GameCreated(gameId, msg.sender, msg.value, deadline);
    }

    /// @notice Join an existing game - winner is determined immediately!
    /// @param gameId The ID of the game to join
    function joinGame(uint256 gameId) 
        external 
        payable 
        gameExists(gameId) 
        inState(gameId, GameState.Open) 
    {
        Game storage game = games[gameId];
        
        if (block.timestamp > game.deadline) revert DeadlinePassed(gameId);
        if (msg.value == 0) revert StakeTooLow();

        game.playerB = msg.sender;
        game.stakeB = msg.value;

        // Determine winner immediately using on-chain randomness
        _resolveGame(gameId);
    }

    /// @notice Cancel a game if no one joins before deadline
    /// @param gameId The ID of the game to cancel
    function cancelGame(uint256 gameId) 
        external 
        gameExists(gameId) 
        inState(gameId, GameState.Open) 
    {
        Game storage game = games[gameId];

        if (msg.sender != game.playerA) revert NotPlayerA(gameId, msg.sender);
        if (block.timestamp <= game.deadline) revert DeadlineNotPassed(gameId);

        game.state = GameState.Resolved;
        
        emit GameCancelled(gameId, game.playerA, game.stakeA);
        
        // Refund player A
        _transferETH(game.playerA, game.stakeA);
    }

    // ============ View Functions ============

    /// @notice Get total number of games created
    function totalGames() external view returns (uint256) {
        return games.length;
    }

    /// @notice Get game information
    function getGame(uint256 gameId) external view gameExists(gameId) returns (
        address playerA,
        address playerB,
        uint256 stakeA,
        uint256 stakeB,
        GameState state,
        address winner,
        uint48 deadline
    ) {
        Game storage g = games[gameId];
        return (g.playerA, g.playerB, g.stakeA, g.stakeB, g.state, g.winner, g.deadline);
    }

    /// @notice Calculate win probabilities for a potential join
    /// @param gameId The ID of the game
    /// @param potentialStake The stake amount player B would put in
    /// @return probA Player A's win probability (out of 10000)
    /// @return probB Player B's win probability (out of 10000)
    function getWinProbabilities(uint256 gameId, uint256 potentialStake) 
        external 
        view 
        gameExists(gameId) 
        returns (uint256 probA, uint256 probB) 
    {
        Game storage game = games[gameId];
        
        if (potentialStake == 0) {
            return (PRECISION, 0);
        }
        
        uint256 totalStake = game.stakeA + potentialStake;
        probA = (game.stakeA * PRECISION) / totalStake;
        probB = PRECISION - probA;
    }

    /// @notice Get open games available to join
    function getOpenGames(uint256 startId, uint256 limit) 
        external 
        view 
        returns (uint256[] memory gameIds, uint256 count) 
    {
        gameIds = new uint256[](limit);
        count = 0;
        
        for (uint256 i = startId; i < games.length && count < limit; i++) {
            if (games[i].state == GameState.Open && block.timestamp <= games[i].deadline) {
                gameIds[count] = i;
                count++;
            }
        }
    }

    // ============ Internal Functions ============

    /// @dev Resolve the game and determine winner using block-based randomness
    function _resolveGame(uint256 gameId) internal {
        Game storage game = games[gameId];

        uint256 totalStake = game.stakeA + game.stakeB;
        
        // Generate randomness from block data
        // Using multiple sources to make it harder to predict
        uint256 randomValue = uint256(keccak256(abi.encodePacked(
            blockhash(block.number - 1),
            block.timestamp,
            block.prevrandao,
            msg.sender,
            game.playerA,
            totalStake,
            gameId
        )));
        
        // Calculate threshold based on stakes (in basis points)
        // Player A's win chance = stakeA / totalStake
        uint256 threshold = (game.stakeA * PRECISION) / totalStake;
        
        // Determine winner: if random % 10000 < threshold, player A wins
        uint256 roll = randomValue % PRECISION;
        bool playerAWins = roll < threshold;
        
        game.winner = playerAWins ? game.playerA : game.playerB;
        game.state = GameState.Resolved;
        
        emit GameResolved(gameId, game.winner, totalStake, roll, threshold);
        
        // Transfer entire pot to winner
        _transferETH(game.winner, totalStake);
    }

    /// @dev Safe ETH transfer with error handling
    function _transferETH(address to, uint256 amount) internal {
        (bool success, ) = to.call{value: amount}("");
        if (!success) revert TransferFailed();
    }
}
