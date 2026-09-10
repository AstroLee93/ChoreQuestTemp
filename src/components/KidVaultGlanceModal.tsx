import React, { useState } from 'react';
import { X, Coins, Target, PiggyBank, Wallet, HeartHandshake, Sparkles, TrendingUp, Check, Edit3 } from 'lucide-react';
import { KidProfile, AppSettings, FamilyDatabase } from '../types';
import { calculateGoalStats, estimateQuestsRemaining } from '../utils/kidcoin';
import { sound } from '../utils/sound';

interface KidVaultGlanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  kid: KidProfile;
  settings: AppSettings;
  onUpdateDatabase?: (updated: FamilyDatabase) => void;
  database?: FamilyDatabase;
}

const FINANCIAL_TIPS = [
  "Captain Penny says: 'Pay yourself first! Saving a little bit from every quest makes giant dreams come true!' ⚓",
  "Smart Spender Tip: Waiting 24 hours before buying a toy helps you know if you really truly love it! 💡",
  "The 3-Jar Secret: One jar to Save for big goals, one jar to Spend on treats, and one jar to Give and help others! 🏺",
  "Compound Superpower: Money saved today is freedom and fun tomorrow! 🚀",
  "Goal Champion: Every single chore brings you one step closer to your dream milestone! ⭐",
];

const PRESET_GOALS = [
  { title: 'Nintendo Switch Game', target: 50, emoji: '🎮' },
  { title: 'LEGO Planetary Space Rover', target: 30, emoji: '🚀' },
  { title: 'Artist Deluxe Watercolor Kit', target: 35, emoji: '🎨' },
  { title: 'Brand New Pro Bicycle', target: 120, emoji: '🚲' },
  { title: 'Theme Park Day Ticket', target: 65, emoji: '🎢' },
  { title: 'Science Microscope Lab', target: 40, emoji: '🔬' },
];

export const KidVaultGlanceModal: React.FC<KidVaultGlanceModalProps> = ({
  isOpen,
  onClose,
  kid,
  settings,
  onUpdateDatabase,
  database,
}) => {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [editTitle, setEditTitle] = useState(kid.savingsGoalTitle || 'My Savings Goal');
  const [editTarget, setEditTarget] = useState<number>(kid.savingsGoalTarget || 40);
  const [editEmoji, setEditEmoji] = useState(kid.savingsGoalEmoji || '🎯');

  if (!isOpen) return null;

  const currentGoalAmount = kid.savingsGoalCurrent ?? Number(((kid.stars || 0) * (settings.kidCoinPointRatio ?? 0.10) * 0.6).toFixed(2));
  const targetGoalAmount = kid.savingsGoalTarget || 50;
  const stats = calculateGoalStats(currentGoalAmount, targetGoalAmount);
  const questsNeeded = estimateQuestsRemaining(stats.remaining, settings.kidCoinPointRatio ?? 0.10, 4);

  const saveBucket = kid.savingsBucketSave ?? currentGoalAmount;
  const spendBucket = kid.savingsBucketSpend ?? Number(((kid.stars || 0) * (settings.kidCoinPointRatio ?? 0.10) * 0.3).toFixed(2));
  const giveBucket = kid.savingsBucketGive ?? Number(((kid.stars || 0) * (settings.kidCoinPointRatio ?? 0.10) * 0.1).toFixed(2));
  const totalCash = Number((saveBucket + spendBucket + giveBucket).toFixed(2));

  // Random tip seeded by day
  const tipIndex = Math.floor(new Date().getDate() % FINANCIAL_TIPS.length);
  const todaysTip = FINANCIAL_TIPS[tipIndex];

  const handleSaveGoal = () => {
    if (!database || !onUpdateDatabase) {
      setIsEditingGoal(false);
      return;
    }
    sound.playTap();
    const updatedKids = database.kids.map((k) => {
      if (k.id === kid.id) {
        return {
          ...k,
          savingsGoalTitle: editTitle.trim() || 'My Savings Goal',
          savingsGoalTarget: Math.max(1, Number(editTarget)),
          savingsGoalEmoji: editEmoji.trim() || '🎯',
        };
      }
      return k;
    });

    onUpdateDatabase({ ...database, kids: updatedKids });
    setIsEditingGoal(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl border-4 border-amber-400 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 p-4 sm:p-5 text-amber-950 flex items-center justify-between border-b-2 border-amber-300">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/90 text-2xl flex items-center justify-center shadow-md">
              {kid.savingsGoalEmoji || '🪙'}
            </div>
            <div>
              <div className="text-[10px] uppercase font-black tracking-wider text-amber-900">
                Kid-Coin Vault Glance
              </div>
              <h2 className="text-xl font-black text-amber-950 leading-tight">
                {kid.name}'s Savings Treasury
              </h2>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            className="w-9 h-9 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-950 flex items-center justify-center cursor-pointer transition-transform active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Active Goal Thermometer */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-slate-800 dark:to-slate-800/60 border-2 border-amber-300 dark:border-amber-500/40 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300 bg-amber-200/60 dark:bg-amber-900/40 px-2 py-0.5 rounded-full">
                  Primary Milestone Goal
                </span>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                  <span>{kid.savingsGoalEmoji || '🎯'}</span>
                  <span>{kid.savingsGoalTitle || 'Nintendo Switch Game'}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setIsEditingGoal(!isEditingGoal);
                }}
                className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-xs font-bold flex items-center gap-1 hover:bg-slate-50 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEditingGoal ? 'Cancel' : 'Edit Goal'}</span>
              </button>
            </div>

            {/* Goal Editor Form */}
            {isEditingGoal ? (
              <div className="mt-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-amber-300 space-y-2.5">
                <div>
                  <label className="text-[11px] font-black text-slate-600 dark:text-slate-300 block mb-1">
                    Goal Name & Emoji
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editEmoji}
                      onChange={(e) => setEditEmoji(e.target.value)}
                      maxLength={2}
                      className="w-12 text-center p-2 rounded-lg border border-slate-300 dark:border-slate-700 font-black text-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      placeholder="🎯"
                    />
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="flex-1 p-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      placeholder="e.g. Nintendo Switch Game"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-black text-slate-600 dark:text-slate-300 block mb-1">
                    Target Price ($ USD)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-slate-400 font-bold">$</span>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      step={1}
                      value={editTarget}
                      onChange={(e) => setEditTarget(Number(e.target.value))}
                      className="w-full pl-7 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-black text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                </div>

                {/* Preset Suggestions */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {PRESET_GOALS.map((pg, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setEditTitle(pg.title);
                        setEditTarget(pg.target);
                        setEditEmoji(pg.emoji);
                      }}
                      className="text-[10px] font-bold px-2 py-1 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-200 cursor-pointer"
                    >
                      {pg.emoji} {pg.title} (${pg.target})
                    </button>
                  ))}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleSaveGoal}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-amber-950 font-black text-xs flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save My Goal</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Visual Progress Bar */}
                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-xs font-black mb-1.5">
                    <span className="text-amber-900 dark:text-amber-300 text-sm">
                      ${currentGoalAmount.toFixed(2)} Saved
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Goal: ${targetGoalAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className="w-full h-4 rounded-full bg-amber-100 dark:bg-slate-700 overflow-hidden p-0.5 border border-amber-300 dark:border-slate-600">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-500 shadow-xs"
                      style={{ width: `${stats.percentage}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs font-bold">
                  <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                    <span>{stats.percentage}% Complete!</span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-700/80 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-600">
                    {stats.isReached ? (
                      <span className="text-emerald-600 font-black">🎉 Goal Reached!</span>
                    ) : (
                      <span>${stats.remaining.toFixed(2)} left (~{questsNeeded} quests)</span>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* The 3 Real-World Budgeting Buckets */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Your 3 Money Buckets (Save, Spend, Give)
              </h4>
              <span className="text-[11px] font-black text-amber-600 dark:text-amber-400">
                Total Vault: ${totalCash.toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {/* Bucket 1: Save */}
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-slate-800 border-2 border-amber-300 dark:border-amber-500/50 flex flex-col items-center text-center">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs mb-1.5">
                  <Target className="w-4 h-4" />
                </div>
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Goal Save
                </div>
                <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                  ${saveBucket.toFixed(2)}
                </div>
                <div className="text-[9px] font-bold text-slate-400 mt-0.5">
                  {settings.kidCoinSplitSavePercent ?? 60}% of Quests
                </div>
              </div>

              {/* Bucket 2: Spend */}
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-slate-800 border-2 border-emerald-300 dark:border-emerald-500/50 flex flex-col items-center text-center">
                <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs mb-1.5">
                  <Wallet className="w-4 h-4" />
                </div>
                <div className="text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  Pocket Spend
                </div>
                <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                  ${spendBucket.toFixed(2)}
                </div>
                <div className="text-[9px] font-bold text-slate-400 mt-0.5">
                  {settings.kidCoinSplitSpendPercent ?? 30}% of Quests
                </div>
              </div>

              {/* Bucket 3: Give */}
              <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-slate-800 border-2 border-indigo-300 dark:border-indigo-500/50 flex flex-col items-center text-center">
                <div className="w-8 h-8 rounded-xl bg-indigo-500 text-white flex items-center justify-center shadow-xs mb-1.5">
                  <HeartHandshake className="w-4 h-4" />
                </div>
                <div className="text-[10px] font-black uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
                  Charity Give
                </div>
                <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                  ${giveBucket.toFixed(2)}
                </div>
                <div className="text-[9px] font-bold text-slate-400 mt-0.5">
                  {settings.kidCoinSplitGivePercent ?? 10}% of Quests
                </div>
              </div>
            </div>
          </div>

          {/* Captain Penny's Tip */}
          <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex items-start gap-3">
            <div className="text-2xl shrink-0">⚓</div>
            <div>
              <h5 className="text-xs font-black text-blue-950 dark:text-blue-200">
                Captain Penny's Treasury Wisdom
              </h5>
              <p className="text-xs text-blue-900 dark:text-blue-300 mt-0.5 leading-relaxed">
                {todaysTip}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-amber-500" />
            <span>Exchange: 10 ⭐ = $1.00 USD</span>
          </div>
          <button
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black text-xs hover:bg-slate-800 active:scale-95 cursor-pointer shadow-xs"
          >
            Back to Missions ⚔️
          </button>
        </div>
      </div>
    </div>
  );
};
