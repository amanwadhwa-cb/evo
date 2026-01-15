import { Address } from "viem";

// Deployed to Base Sepolia
export const bettingGameContract = "0x2FE8Ee79efBDBBe13Ac1B4EfE9d5cE8A3989c8F4" as Address;

export enum GameState {
  Open = 0,
  Resolved = 1,
}

export const BettingGameAbi = [
  {
    inputs: [],
    stateMutability: "nonpayable",
    type: "constructor",
  },
  {
    inputs: [{ internalType: "uint256", name: "gameId", type: "uint256" }],
    name: "DeadlineNotPassed",
    type: "error",
  },
  {
    inputs: [{ internalType: "uint256", name: "gameId", type: "uint256" }],
    name: "DeadlinePassed",
    type: "error",
  },
  {
    inputs: [{ internalType: "uint256", name: "gameId", type: "uint256" }],
    name: "GameDoesNotExist",
    type: "error",
  },
  {
    inputs: [
      { internalType: "uint256", name: "gameId", type: "uint256" },
      { internalType: "enum BettingGame.GameState", name: "expected", type: "uint8" },
      { internalType: "enum BettingGame.GameState", name: "actual", type: "uint8" },
    ],
    name: "InvalidGameState",
    type: "error",
  },
  {
    inputs: [
      { internalType: "uint256", name: "gameId", type: "uint256" },
      { internalType: "address", name: "sender", type: "address" },
    ],
    name: "NotPlayerA",
    type: "error",
  },
  {
    inputs: [],
    name: "StakeTooLow",
    type: "error",
  },
  {
    inputs: [],
    name: "TransferFailed",
    type: "error",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "gameId", type: "uint256" },
      { indexed: true, internalType: "address", name: "playerA", type: "address" },
      { indexed: false, internalType: "uint256", name: "refundAmount", type: "uint256" },
    ],
    name: "GameCancelled",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "gameId", type: "uint256" },
      { indexed: true, internalType: "address", name: "playerA", type: "address" },
      { indexed: false, internalType: "uint256", name: "stake", type: "uint256" },
      { indexed: false, internalType: "uint48", name: "deadline", type: "uint48" },
    ],
    name: "GameCreated",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "gameId", type: "uint256" },
      { indexed: true, internalType: "address", name: "winner", type: "address" },
      { indexed: false, internalType: "uint256", name: "totalPot", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "winningRoll", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "threshold", type: "uint256" },
    ],
    name: "GameResolved",
    type: "event",
  },
  {
    inputs: [],
    name: "JOIN_TIMEOUT",
    outputs: [{ internalType: "uint48", name: "", type: "uint48" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "PRECISION",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "gameId", type: "uint256" }],
    name: "cancelGame",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [],
    name: "createGame",
    outputs: [{ internalType: "uint256", name: "gameId", type: "uint256" }],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    name: "games",
    outputs: [
      { internalType: "address", name: "playerA", type: "address" },
      { internalType: "address", name: "playerB", type: "address" },
      { internalType: "uint256", name: "stakeA", type: "uint256" },
      { internalType: "uint256", name: "stakeB", type: "uint256" },
      { internalType: "uint48", name: "createdAt", type: "uint48" },
      { internalType: "uint48", name: "deadline", type: "uint48" },
      { internalType: "enum BettingGame.GameState", name: "state", type: "uint8" },
      { internalType: "address", name: "winner", type: "address" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "gameId", type: "uint256" }],
    name: "getGame",
    outputs: [
      { internalType: "address", name: "playerA", type: "address" },
      { internalType: "address", name: "playerB", type: "address" },
      { internalType: "uint256", name: "stakeA", type: "uint256" },
      { internalType: "uint256", name: "stakeB", type: "uint256" },
      { internalType: "enum BettingGame.GameState", name: "state", type: "uint8" },
      { internalType: "address", name: "winner", type: "address" },
      { internalType: "uint48", name: "deadline", type: "uint48" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "startId", type: "uint256" },
      { internalType: "uint256", name: "limit", type: "uint256" },
    ],
    name: "getOpenGames",
    outputs: [
      { internalType: "uint256[]", name: "gameIds", type: "uint256[]" },
      { internalType: "uint256", name: "count", type: "uint256" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "gameId", type: "uint256" },
      { internalType: "uint256", name: "potentialStake", type: "uint256" },
    ],
    name: "getWinProbabilities",
    outputs: [
      { internalType: "uint256", name: "probA", type: "uint256" },
      { internalType: "uint256", name: "probB", type: "uint256" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "gameId", type: "uint256" }],
    name: "joinGame",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [],
    name: "totalGames",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

// Helper type for game data
export interface GameData {
  playerA: Address;
  playerB: Address;
  stakeA: bigint;
  stakeB: bigint;
  state: GameState;
  winner: Address;
  deadline: number;
}

// Helper to format game state to human-readable string
export function getGameStateLabel(state: GameState): string {
  switch (state) {
    case GameState.Open:
      return "Open - Join Now!";
    case GameState.Resolved:
      return "Completed";
    default:
      return "Unknown";
  }
}
