'use client';

import { useState, useEffect } from 'react';
import {
  ConnectWallet,
  Wallet,
  WalletDropdown,
  WalletDropdownLink,
  WalletDropdownDisconnect,
} from '@coinbase/onchainkit/wallet';
import {
  Address,
  Avatar,
  Name,
  Identity,
  EthBalance,
} from '@coinbase/onchainkit/identity';
import { Transaction, TransactionButton, TransactionSponsor, TransactionStatus, TransactionStatusAction, TransactionStatusLabel } from "@coinbase/onchainkit/transaction";
import { encodeFunctionData, formatEther, parseEther } from 'viem';
import { useAccount, useChainId, useReadContract, useSwitchChain } from 'wagmi';
import { baseSepolia } from 'viem/chains';
import { BettingGameAbi, bettingGameContract, GameState, getGameStateLabel } from '@/app/lib/BettingGame';
import Link from 'next/link';

// Game Card Component
function GameCard({ gameId, address, onJoin }: { gameId: number; address?: string; onJoin: (gameId: number) => void }) {
  const { data: gameData } = useReadContract({
    abi: BettingGameAbi,
    address: bettingGameContract,
    functionName: 'getGame',
    args: [BigInt(gameId)],
  });

  if (!gameData) return null;

  const [playerA, playerB, stakeA, stakeB, state, winner] = gameData;
  const totalPot = stakeA + stakeB;
  const isCreator = address?.toLowerCase() === playerA.toLowerCase();
  const isWinner = address?.toLowerCase() === winner.toLowerCase();
  const isParticipant = address?.toLowerCase() === playerA.toLowerCase() || address?.toLowerCase() === playerB.toLowerCase();

  return (
    <div className={`bg-gradient-to-br ${
      state === GameState.Resolved 
        ? isWinner 
          ? 'from-emerald-900/50 to-green-900/50 border-emerald-500/50' 
          : isParticipant 
            ? 'from-red-900/30 to-slate-900 border-red-500/30'
            : 'from-slate-800/50 to-slate-900 border-slate-700'
        : 'from-slate-800 to-slate-900 border-slate-700 hover:border-cyan-500/50'
    } rounded-2xl p-6 border transition-all`}>
      <div className="flex justify-between items-start mb-4">
        <span className="text-cyan-400 font-mono text-sm">Game #{gameId}</span>
        <span className={`text-xs px-2 py-1 rounded-full ${
          state === GameState.Open ? 'bg-green-500/20 text-green-400' : 'bg-slate-500/20 text-slate-400'
        }`}>
          {getGameStateLabel(state)}
        </span>
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Creator Stake:</span>
          <span className="text-white font-medium">{formatEther(stakeA)} ETH</span>
        </div>
        {stakeB > BigInt(0) && (
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Challenger Stake:</span>
            <span className="text-white font-medium">{formatEther(stakeB)} ETH</span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Total Pot:</span>
          <span className="text-cyan-400 font-bold">{formatEther(totalPot)} ETH</span>
        </div>
      </div>

      {state === GameState.Open && !isCreator && (
        <button
          onClick={() => onJoin(gameId)}
          className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-lg font-medium hover:from-cyan-400 hover:to-blue-500 transition-all"
        >
          🎲 Join & Play
        </button>
      )}

      {state === GameState.Open && isCreator && (
        <div className="text-center text-sm text-yellow-400">
          ⏳ Waiting for opponent...
        </div>
      )}

      {state === GameState.Resolved && winner !== '0x0000000000000000000000000000000000000000' && (
        <div className={`text-center p-3 rounded-lg ${isWinner ? 'bg-emerald-500/20' : 'bg-slate-800/50'}`}>
          {isWinner ? (
            <div>
              <span className="text-2xl">🎉</span>
              <p className="text-emerald-400 font-bold">You Won {formatEther(totalPot)} ETH!</p>
            </div>
          ) : isParticipant ? (
            <div>
              <span className="text-2xl">😢</span>
              <p className="text-red-400">You lost this round</p>
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              Winner: <span className="text-cyan-400 font-mono">{winner.slice(0, 6)}...{winner.slice(-4)}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// Create Game Modal
function CreateGameModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [stakeAmount, setStakeAmount] = useState('0.001');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-slate-900 rounded-2xl p-8 max-w-md w-full mx-4 border border-slate-700">
        <h2 className="text-2xl font-bold text-white mb-2">Create New Game</h2>
        <p className="text-slate-400 text-sm mb-6">Set your stake and wait for an opponent to join.</p>
        
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm text-slate-400 mb-2">Your Stake (ETH)</label>
            <input
              type="number"
              step="0.001"
              min="0.001"
              value={stakeAmount}
              onChange={(e) => setStakeAmount(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white text-xl focus:border-cyan-500 focus:outline-none"
              placeholder="0.001"
            />
          </div>
          
          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
            <p className="text-sm text-slate-400">How it works:</p>
            <ul className="text-sm text-slate-300 mt-2 space-y-1">
              <li>• You stake ETH and wait for an opponent</li>
              <li>• When they join, winner is determined instantly</li>
              <li>• Your win chance = your stake / total pot</li>
            </ul>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-slate-700 rounded-lg font-medium hover:bg-slate-600 transition-all"
          >
            Cancel
          </button>
          <div className="flex-1">
            <Transaction
              calls={[{
                to: bettingGameContract,
                value: parseEther(stakeAmount || '0'),
                data: encodeFunctionData({
                  abi: BettingGameAbi,
                  functionName: 'createGame',
                  args: [],
                }),
              }]}
              onSuccess={onClose}
            >
              <TransactionButton text="Create Game" className="w-full" />
              <TransactionSponsor />
              <TransactionStatus>
                <TransactionStatusLabel />
                <TransactionStatusAction />
              </TransactionStatus>
            </Transaction>
          </div>
        </div>
      </div>
    </div>
  );
}

// Join Game Modal
function JoinGameModal({ isOpen, onClose, gameId }: { isOpen: boolean; onClose: () => void; gameId: number | null }) {
  const [stakeAmount, setStakeAmount] = useState('0.001');

  const { data: gameData } = useReadContract({
    abi: BettingGameAbi,
    address: bettingGameContract,
    functionName: 'getGame',
    args: gameId !== null ? [BigInt(gameId)] : undefined,
    query: { enabled: gameId !== null },
  });

  if (!isOpen || gameId === null) return null;

  const creatorStake = gameData ? gameData[2] : BigInt(0);

  // Calculate win probability based on entered stake
  const stakeWei = parseEther(stakeAmount || '0');
  const totalPot = creatorStake + stakeWei;
  const winProbability = totalPot > BigInt(0) ? (stakeWei * BigInt(10000)) / totalPot : BigInt(0);
  const creatorProbability = totalPot > BigInt(0) ? (creatorStake * BigInt(10000)) / totalPot : BigInt(0);

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-slate-900 rounded-2xl p-8 max-w-md w-full mx-4 border border-slate-700">
        <h2 className="text-2xl font-bold text-white mb-2">Join Game #{gameId}</h2>
        <p className="text-slate-400 text-sm mb-6">Winner is determined instantly when you join!</p>
        
        <div className="space-y-4 mb-6">
          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">Creator&apos;s Stake:</span>
              <span className="text-white font-bold">{formatEther(creatorStake)} ETH</span>
            </div>
          </div>

          <div>
            <label className="block text-sm text-slate-400 mb-2">Your Stake (ETH)</label>
            <input
              type="number"
              step="0.001"
              min="0.001"
              value={stakeAmount}
              onChange={(e) => setStakeAmount(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 text-white text-xl focus:border-cyan-500 focus:outline-none"
              placeholder="0.001"
            />
          </div>

          <div className="bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 rounded-lg p-4 border border-emerald-500/30">
            <div className="grid grid-cols-2 gap-4 mb-3">
              <div className="text-center">
                <p className="text-sm text-slate-400">Your Win Chance</p>
                <p className="text-2xl font-bold text-emerald-400">{Number(winProbability) / 100}%</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-slate-400">Creator&apos;s Chance</p>
                <p className="text-2xl font-bold text-orange-400">{Number(creatorProbability) / 100}%</p>
              </div>
            </div>
            <div className="text-center border-t border-slate-700 pt-3">
              <p className="text-sm text-slate-400">Total Pot</p>
              <p className="text-xl font-bold text-cyan-400">{formatEther(totalPot)} ETH</p>
            </div>
          </div>

          <div className="bg-yellow-500/10 rounded-lg p-3 border border-yellow-500/30">
            <p className="text-sm text-yellow-400 text-center">
              ⚡ Winner determined instantly on-chain when you join!
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-slate-700 rounded-lg font-medium hover:bg-slate-600 transition-all"
          >
            Cancel
          </button>
          <div className="flex-1">
            <Transaction
              calls={[{
                to: bettingGameContract,
                value: parseEther(stakeAmount || '0'),
                data: encodeFunctionData({
                  abi: BettingGameAbi,
                  functionName: 'joinGame',
                  args: [BigInt(gameId)],
                }),
              }]}
              onSuccess={onClose}
            >
              <TransactionButton text="🎲 Join & Play!" className="w-full" />
              <TransactionSponsor />
              <TransactionStatus>
                <TransactionStatusLabel />
                <TransactionStatusAction />
              </TransactionStatus>
            </Transaction>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GamePage() {
  const account = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [joinGameId, setJoinGameId] = useState<number | null>(null);

  // Enforce Base Sepolia
  useEffect(() => {
    if (chainId && chainId !== baseSepolia.id) {
      switchChain({ chainId: baseSepolia.id });
    }
  }, [chainId, switchChain]);

  const { data: totalGames } = useReadContract({
    abi: BettingGameAbi,
    address: bettingGameContract,
    functionName: 'totalGames',
  });

  const { data: openGames } = useReadContract({
    abi: BettingGameAbi,
    address: bettingGameContract,
    functionName: 'getOpenGames',
    args: [BigInt(0), BigInt(20)],
  });

  // Get all game IDs for display (show recent games)
  const allGameIds = totalGames ? Array.from({ length: Number(totalGames) }, (_, i) => Number(totalGames) - 1 - i) : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-slate-400 hover:text-white transition-colors">
              ← Back
            </Link>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              🎲 Zero EV Game
            </h1>
          </div>
          
          <Wallet>
            <ConnectWallet>
              <Avatar className="h-6 w-6" />
              <Name />
            </ConnectWallet>
            <WalletDropdown>
              <Identity className="px-4 pt-3 pb-2" hasCopyAddressOnClick>
                <Avatar />
                <Name />
                <Address />
                <EthBalance />
              </Identity>
              <WalletDropdownLink
                icon="wallet"
                href="https://keys.coinbase.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                Wallet
              </WalletDropdownLink>
              <WalletDropdownDisconnect />
            </WalletDropdown>
          </Wallet>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">Instant Provably Fair Betting</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Stake ETH and compete 1v1. Your win probability equals your stake proportion.
            Winner is determined instantly when the challenger joins!
          </p>
        </div>

        {!account.address ? (
          <div className="text-center py-20">
            <p className="text-slate-400 mb-6">Connect your wallet to start playing</p>
            <Wallet>
              <ConnectWallet>
                <Avatar className="h-6 w-6" />
                <Name />
              </ConnectWallet>
            </Wallet>
          </div>
        ) : (
          <>
            {/* Create Game Button */}
            <div className="flex justify-center mb-8">
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl font-bold text-lg hover:from-cyan-400 hover:to-blue-500 transition-all shadow-lg shadow-cyan-500/25"
              >
                + Create New Game
              </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 text-center">
                <p className="text-4xl font-bold text-cyan-400">{totalGames?.toString() || '0'}</p>
                <p className="text-slate-400">Total Games</p>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 text-center">
                <p className="text-4xl font-bold text-emerald-400">{openGames ? openGames[1].toString() : '0'}</p>
                <p className="text-slate-400">Open Games</p>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 text-center">
                <p className="text-4xl font-bold text-purple-400">0%</p>
                <p className="text-slate-400">House Edge</p>
              </div>
            </div>

            {/* Games Grid */}
            <h3 className="text-xl font-bold mb-4">All Games</h3>
            {allGameIds.length === 0 ? (
              <div className="text-center py-12 bg-slate-800/30 rounded-xl border border-slate-700">
                <p className="text-slate-400">No games yet. Be the first to create one!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {allGameIds.map((id) => (
                  <GameCard 
                    key={id} 
                    gameId={id}
                    address={account.address}
                    onJoin={(gameId) => setJoinGameId(gameId)} 
                  />
                ))}
              </div>
            )}

            {/* Modals */}
            <CreateGameModal
              isOpen={showCreateModal}
              onClose={() => setShowCreateModal(false)}
            />
            <JoinGameModal
              isOpen={joinGameId !== null}
              onClose={() => setJoinGameId(null)}
              gameId={joinGameId}
            />
          </>
        )}

        {/* How It Works */}
        <div className="mt-16 bg-slate-800/30 rounded-2xl p-8 border border-slate-700">
          <h3 className="text-2xl font-bold mb-6 text-center">How It Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-cyan-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">1️⃣</span>
              </div>
              <h4 className="font-bold mb-2">Create Game</h4>
              <p className="text-sm text-slate-400">Stake any amount of ETH and wait for a challenger</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-cyan-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">2️⃣</span>
              </div>
              <h4 className="font-bold mb-2">Challenger Joins</h4>
              <p className="text-sm text-slate-400">Another player joins with their stake amount</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-cyan-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">3️⃣</span>
              </div>
              <h4 className="font-bold mb-2">Instant Winner!</h4>
              <p className="text-sm text-slate-400">Winner is determined on-chain and receives the full pot instantly</p>
            </div>
          </div>
          
          <div className="mt-8 p-4 bg-emerald-500/10 rounded-lg border border-emerald-500/30">
            <p className="text-center text-emerald-400">
              <strong>Zero Expected Value:</strong> If you stake 30% of the pot, you have exactly 30% chance to win 100% of it!
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
