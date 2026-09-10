import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  Coins,
  ArrowRight,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Sliders,
  Play,
  Zap,
  Terminal,
  Server,
  RefreshCw,
  Target,
  Wallet,
  HeartHandshake,
  Activity,
  AlertCircle
} from 'lucide-react';
import { FamilyDatabase, KidProfile, KidCoinWebhookEvent } from '../types';
import { sound } from '../utils/sound';
import { calculateKidCoinSplit, calculateGoalStats } from '../utils/kidcoin';

interface KidCoinModalProps {
  isOpen: boolean;
  onClose: () => void;
  database: FamilyDatabase;
  onUpdateDatabase: (updated: FamilyDatabase) => void;
}

type TabType = 'webhook' | 'split' | 'goals' | 'json' | 'docker';

export const KidCoinModal: React.FC<KidCoinModalProps> = ({
  isOpen,
  onClose,
  database,
  onUpdateDatabase,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('webhook');
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedCompose, setCopiedCompose] = useState(false);
  const [recentEvents, setRecentEvents] = useState<KidCoinWebhookEvent[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [testStatus, setTestStatus] = useState<{
    loading: boolean;
    success?: boolean;
    message?: string;
    latency?: number;
  } | null>(null);

  // Settings
  const isIntegrationEnabled = database.settings?.kidCoinIntegrationEnabled ?? true;
  const isAutoWebhookEnabled = database.settings?.kidCoinAutoWebhookEnabled ?? true;
  const currentVaultUrl = database.settings?.kidCoinVaultUrl || 'http://localhost:3001';
  const currentRatio = database.settings?.kidCoinPointRatio ?? 0.10;
  const savePercent = database.settings?.kidCoinSplitSavePercent ?? 60;
  const spendPercent = database.settings?.kidCoinSplitSpendPercent ?? 30;
  const givePercent = database.settings?.kidCoinSplitGivePercent ?? 10;

  // Fetch recent webhook events when modal opens or on webhook tab
  useEffect(() => {
    if (isOpen && activeTab === 'webhook') {
      fetchEvents();
    }
  }, [isOpen, activeTab]);

  const fetchEvents = async () => {
    setIsLoadingEvents(true);
    try {
      const res = await fetch('/api/kidcoin/events');
      if (res.ok) {
        const data = await res.json();
        setRecentEvents(data.events || []);
      }
    } catch {
      // Ignore in mock/preview
    } finally {
      setIsLoadingEvents(false);
    }
  };

  // Format chore data as expected by Kid-Coin parser
  const exportPayload = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const activeChores = (database.chores || []).filter((c) => c.isActive !== false);

    return activeChores.map((c) => {
      const catObj = (database.categories || []).find((cat) => cat.id === c.categoryId);
      const categoryName = catObj ? catObj.name : c.categoryId;
      const totalPoints = Number(c.stars || 0) + (c.isBounty ? Number(c.bountyBonusStars || 0) : 0);
      const isCompleted = (database.logs || []).some(
        (l) => l.choreId === c.id && l.date === today && l.status === 'completed'
      );
      const cashReward = Math.max(0.25, Number((totalPoints * currentRatio).toFixed(2)));

      return {
        id: c.id,
        task: c.title,
        title: c.title,
        points: totalPoints,
        stars: c.stars,
        rewardAmount: cashReward,
        category: categoryName,
        icon: c.icon || '⚔️',
        completed: isCompleted,
        frequency: c.frequency,
        assignedTo: c.assignedKidIds?.includes('all') ? 'All Kids' : 'Assigned Kids',
        description: c.description || '',
      };
    });
  }, [database, currentRatio]);

  const jsonString = useMemo(() => JSON.stringify(exportPayload, null, 2), [exportPayload]);

  if (!isOpen) return null;

  const handleToggleIntegration = () => {
    sound.playTap();
    onUpdateDatabase({
      ...database,
      settings: {
        ...database.settings,
        kidCoinIntegrationEnabled: !isIntegrationEnabled,
      },
    });
  };

  const handleToggleAutoWebhook = () => {
    sound.playTap();
    onUpdateDatabase({
      ...database,
      settings: {
        ...database.settings,
        kidCoinAutoWebhookEnabled: !isAutoWebhookEnabled,
      },
    });
  };

  const handleUpdateVaultUrl = (url: string) => {
    onUpdateDatabase({
      ...database,
      settings: {
        ...database.settings,
        kidCoinVaultUrl: url,
      },
    });
  };

  const handleUpdateRatio = (ratio: number) => {
    sound.playTap();
    onUpdateDatabase({
      ...database,
      settings: {
        ...database.settings,
        kidCoinPointRatio: ratio,
      },
    });
  };

  const handleApplySplitPreset = (save: number, spend: number, give: number) => {
    sound.playTap();
    onUpdateDatabase({
      ...database,
      settings: {
        ...database.settings,
        kidCoinSplitSavePercent: save,
        kidCoinSplitSpendPercent: spend,
        kidCoinSplitGivePercent: give,
      },
    });
  };

  const handleUpdateCustomSplit = (type: 'save' | 'spend' | 'give', value: number) => {
    const val = Math.max(0, Math.min(100, Math.round(value)));
    let newSave = savePercent;
    let newSpend = spendPercent;
    let newGive = givePercent;

    if (type === 'save') {
      newSave = val;
      const remaining = 100 - newSave;
      newSpend = Math.round(remaining * 0.75);
      newGive = 100 - newSave - newSpend;
    } else if (type === 'spend') {
      newSpend = val;
      const remaining = 100 - newSpend;
      newSave = Math.round(remaining * 0.8);
      newGive = 100 - newSpend - newSave;
    } else {
      newGive = val;
      const remaining = 100 - newGive;
      newSave = Math.round(remaining * 0.7);
      newSpend = 100 - newGive - newSave;
    }

    onUpdateDatabase({
      ...database,
      settings: {
        ...database.settings,
        kidCoinSplitSavePercent: newSave,
        kidCoinSplitSpendPercent: newSpend,
        kidCoinSplitGivePercent: newGive,
      },
    });
  };

  const handleCopyJson = () => {
    sound.playTap();
    navigator.clipboard.writeText(jsonString);
    setCopiedJson(true);
    sound.playRewardRedeemed();
    setTimeout(() => setCopiedJson(false), 2500);
  };

  const handleDownloadJson = () => {
    sound.playTap();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chorequest-kidcoin-sync-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTestBridge = async () => {
    sound.playTap();
    setTestStatus({ loading: true });
    const startTime = performance.now();

    try {
      const sampleKid = database.kids[0] || { id: 'kid-1', name: 'Sample Scout' };
      const res = await fetch('/api/kidcoin/dispatch-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: 'chore.completed',
          kidId: sampleKid.id,
          kidName: sampleKid.name,
          choreTitle: 'Sample Quest Sync Test',
          stars: 5,
          dollarAmount: 0.5,
          split: { save: 0.3, spend: 0.15, give: 0.05 },
          goalTitle: sampleKid.savingsGoalTitle || 'Savings Milestone',
          vaultUrl: currentVaultUrl,
        }),
      });

      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (res.ok) {
        const data = await res.json();
        setTestStatus({
          loading: false,
          success: true,
          latency,
          message: data.message || `Sync dispatched successfully (${latency}ms)! Event recorded in vault log.`,
        });
        fetchEvents();
      } else {
        setTestStatus({
          loading: false,
          success: false,
          message: `HTTP error ${res.status}: ${res.statusText}`,
        });
      }
    } catch (err: any) {
      setTestStatus({
        loading: false,
        success: false,
        message: err.message || 'Connection failed',
      });
    }
  };

  const DOCKER_COMPOSE_SNIPPET = `version: '3.8'

services:
  # 1. Chore Quest (Family Quest, Calendar & Kiosk Hub)
  chore-quest:
    image: astrolee93/chore-quest:latest
    container_name: chore-quest
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - PORT=3000
      - NODE_ENV=production
      - CORS_ORIGIN=*
    volumes:
      - chorequest-data:/app/data
    networks:
      - pi-stack-net

  # 2. KidCoin (Offline Encrypted Savings Vault)
  kidcoin:
    image: astrolee93/kid-coin:latest
    container_name: kidcoin-vault
    restart: unless-stopped
    ports:
      - "3001:3000"
    environment:
      - PORT=3000
      - CHOREQUEST_URL=http://chore-quest:3000
    volumes:
      - kidcoin-data:/app/data
    depends_on:
      - chore-quest
    networks:
      - pi-stack-net

volumes:
  chorequest-data:
    driver: local
  kidcoin-data:
    driver: local

networks:
  pi-stack-net:
    driver: bridge`;

  const handleCopyCompose = () => {
    sound.playTap();
    navigator.clipboard.writeText(DOCKER_COMPOSE_SNIPPET);
    setCopiedCompose(true);
    sound.playRewardRedeemed();
    setTimeout(() => setCopiedCompose(false), 2500);
  };

  // Split simulation preview
  const sampleStars = 10;
  const splitSim = calculateKidCoinSplit(sampleStars, currentRatio, savePercent, spendPercent, givePercent);

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl border-2 sm:border-4 border-amber-300 dark:border-amber-500/50 max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 text-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-2xl shadow-inner border border-white/30">
              🪙
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base sm:text-lg tracking-tight">
                  Kid-Coin OS Redesign Bridge
                </h3>
                <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full bg-white/25 text-white border border-white/30">
                  v3.0 Real-Time
                </span>
              </div>
              <p className="text-xs text-amber-100 font-medium">
                Autonomous quest-to-vault synchronization, smart budgeting splits & goal bounties
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Controls Bar */}
        <div className="bg-amber-50/80 dark:bg-slate-800 border-b border-amber-200 dark:border-slate-700 px-4 py-2.5 flex items-center justify-between flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-black text-slate-800 dark:text-slate-200">
              Chore Quest Vault Broker:
            </span>
            <code className="bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-amber-200 dark:border-slate-700 font-mono text-[11px] text-amber-900 dark:text-amber-300 font-bold">
              /api/kidcoin/*
            </code>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <span className="font-black text-slate-700 dark:text-slate-300 text-xs">Integration:</span>
              <input
                type="checkbox"
                checked={isIntegrationEnabled}
                onChange={handleToggleIntegration}
                className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-amber-300 cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-2 pt-2 gap-1 overflow-x-auto shrink-0 scrollbar-none">
          <button
            onClick={() => setActiveTab('webhook')}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'webhook'
                ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-300 border-t-2 border-x border-slate-200 dark:border-slate-700 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-amber-500" />
            <span>Live Auto-Sync</span>
          </button>

          <button
            onClick={() => setActiveTab('split')}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'split'
                ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-300 border-t-2 border-x border-slate-200 dark:border-slate-700 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-amber-500" />
            <span>Smart Split Engine</span>
          </button>

          <button
            onClick={() => setActiveTab('goals')}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'goals'
                ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-300 border-t-2 border-x border-slate-200 dark:border-slate-700 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Target className="w-3.5 h-3.5 text-amber-500" />
            <span>Kid Goals & Wallets</span>
          </button>

          <button
            onClick={() => setActiveTab('json')}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'json'
                ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-300 border-t-2 border-x border-slate-200 dark:border-slate-700 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            <span>1-Click JSON</span>
          </button>

          <button
            onClick={() => setActiveTab('docker')}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'docker'
                ? 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-300 border-t-2 border-x border-slate-200 dark:border-slate-700 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Server className="w-3.5 h-3.5 text-amber-500" />
            <span>Docker & Pi Stack</span>
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 bg-white dark:bg-slate-900">
          {/* TAB 1: WEBHOOK & LIVE AUTO-SYNC */}
          {activeTab === 'webhook' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-slate-800/80 border border-amber-200 dark:border-slate-700">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h4 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-500" />
                      <span>Instant Event-Driven Webhooks</span>
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Whenever a kid finishes a quest, Chore Quest automatically pushes the event to Kid-Coin without any manual export!
                    </p>
                  </div>
                  <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-slate-700 cursor-pointer shadow-2xs">
                    <span className="text-xs font-black text-slate-800 dark:text-white">Auto-Dispatch:</span>
                    <input
                      type="checkbox"
                      checked={isAutoWebhookEnabled}
                      onChange={handleToggleAutoWebhook}
                      className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-amber-300 cursor-pointer"
                    />
                  </label>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                      Kid-Coin Vault URL (LAN or Hostname)
                    </label>
                    <input
                      type="text"
                      value={currentVaultUrl}
                      onChange={(e) => handleUpdateVaultUrl(e.target.value)}
                      placeholder="http://localhost:3001 or http://192.168.1.50:3001"
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      disabled={testStatus?.loading}
                      onClick={handleTestBridge}
                      className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-amber-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      {testStatus?.loading ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>Test & Dispatch</span>
                    </button>
                  </div>
                </div>

                {/* Status Result Message */}
                {testStatus && (
                  <div
                    className={`mt-3 p-3 rounded-xl text-xs font-bold border flex items-start gap-2 ${
                      testStatus.success
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                        : 'bg-rose-50 border-rose-300 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'
                    }`}
                  >
                    <div className="shrink-0 mt-0.5">
                      {testStatus.success ? '✅' : '⚠️'}
                    </div>
                    <div>
                      <div>{testStatus.message}</div>
                      {testStatus.latency && (
                        <div className="text-[10px] opacity-80 mt-0.5 font-mono">
                          Roundtrip latency: {testStatus.latency}ms
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Live Webhook Feed */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <h4 className="font-black text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Recent Outbound Event Log ({recentEvents.length})
                    </h4>
                    {isLoadingEvents && <RefreshCw className="w-3 h-3 animate-spin text-slate-400" />}
                  </div>
                  <button
                    onClick={fetchEvents}
                    className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Refresh</span>
                  </button>
                </div>

                {recentEvents.length === 0 ? (
                  <div className="text-center py-8 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-slate-400 text-xs">
                    No webhooks dispatched yet. Complete a quest in Kiosk or Kid Mode to see live events! 🚀
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {recentEvents.map((evt) => (
                      <div
                        key={evt.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-900 dark:text-white">
                              {evt.kidName}
                            </span>
                            <span className="text-slate-400">•</span>
                            <span className="text-amber-700 dark:text-amber-400 font-bold">
                              {evt.choreTitle}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-[10px] font-black text-amber-900 dark:text-amber-200">
                              +{evt.stars} ⭐ (${evt.dollarAmount.toFixed(2)})
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1 font-mono">
                            Split: Save ${evt.split.save.toFixed(2)} | Spend ${evt.split.spend.toFixed(2)} | Give ${evt.split.give.toFixed(2)}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              evt.status === 'success'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                            }`}
                          >
                            {evt.status === 'success' ? 'Dispatched' : 'Queued (Offline)'}
                          </span>
                          <div className="text-[9px] text-slate-400 mt-0.5">
                            {new Date(evt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SMART SPLIT ENGINE */}
          {activeTab === 'split' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-slate-800/80 border border-amber-200 dark:border-slate-700">
                <h4 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-500" />
                  <span>The Real-World 3-Bucket System</span>
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Every chore automatically distributes earned earnings into Save, Spend, and Give jars according to your family's values.
                </p>

                {/* Preset Buttons */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplySplitPreset(60, 30, 10)}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white hover:bg-amber-100 cursor-pointer shadow-2xs"
                  >
                    Classic (60% / 30% / 10%)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplySplitPreset(75, 15, 10)}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white hover:bg-amber-100 cursor-pointer shadow-2xs"
                  >
                    High Saver (75% / 15% / 10%)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplySplitPreset(50, 30, 20)}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white hover:bg-amber-100 cursor-pointer shadow-2xs"
                  >
                    Generous Giver (50% / 30% / 20%)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplySplitPreset(40, 50, 10)}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white hover:bg-amber-100 cursor-pointer shadow-2xs"
                  >
                    Pocket Cash (40% / 50% / 10%)
                  </button>
                </div>

                {/* Custom Split Sliders */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Save */}
                  <div className="p-3 rounded-xl bg-amber-100/50 dark:bg-slate-900 border border-amber-300 dark:border-amber-500/30">
                    <div className="flex items-center justify-between text-xs font-black text-amber-900 dark:text-amber-300 mb-1">
                      <span className="flex items-center gap-1">
                        <Target className="w-3.5 h-3.5 text-amber-600" /> Save (Milestone)
                      </span>
                      <span>{savePercent}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      step={5}
                      value={savePercent}
                      onChange={(e) => handleUpdateCustomSplit('save', Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>

                  {/* Spend */}
                  <div className="p-3 rounded-xl bg-emerald-100/50 dark:bg-slate-900 border border-emerald-300 dark:border-emerald-500/30">
                    <div className="flex items-center justify-between text-xs font-black text-emerald-900 dark:text-emerald-300 mb-1">
                      <span className="flex items-center gap-1">
                        <Wallet className="w-3.5 h-3.5 text-emerald-600" /> Spend (Wallet)
                      </span>
                      <span>{spendPercent}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      step={5}
                      value={spendPercent}
                      onChange={(e) => handleUpdateCustomSplit('spend', Number(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>

                  {/* Give */}
                  <div className="p-3 rounded-xl bg-indigo-100/50 dark:bg-slate-900 border border-indigo-300 dark:border-indigo-500/30">
                    <div className="flex items-center justify-between text-xs font-black text-indigo-900 dark:text-indigo-300 mb-1">
                      <span className="flex items-center gap-1">
                        <HeartHandshake className="w-3.5 h-3.5 text-indigo-600" /> Give (Charity)
                      </span>
                      <span>{givePercent}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={50}
                      step={5}
                      value={givePercent}
                      onChange={(e) => handleUpdateCustomSplit('give', Number(e.target.value))}
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Star-to-Dollar Exchange Rate */}
                <div className="mt-4 pt-3 border-t border-amber-200 dark:border-slate-700 flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                    Point Exchange Rate:
                  </span>
                  <div className="flex items-center gap-2">
                    {[
                      { label: '10 ⭐ = $1.00 ($0.10/pt)', val: 0.10 },
                      { label: '20 ⭐ = $1.00 ($0.05/pt)', val: 0.05 },
                      { label: '4 ⭐ = $1.00 ($0.25/pt)', val: 0.25 },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => handleUpdateRatio(opt.val)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          currentRatio === opt.val
                            ? 'bg-amber-500 text-amber-950 font-black'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Simulator Preview */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white shadow-md">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                  Live Smart Split Simulation
                </div>
                <div className="mt-1 text-sm font-bold text-white/90">
                  When a kid earns a <span className="text-amber-300 font-black">{sampleStars} ⭐</span> quest (${splitSim.totalDollars.toFixed(2)}):
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/15">
                    <div className="text-[10px] text-amber-300 font-bold">Goal Savings</div>
                    <div className="text-base font-black text-white mt-0.5">
                      +${splitSim.saveDollars.toFixed(2)}
                    </div>
                    <div className="text-[9px] text-white/70">{savePercent}%</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/15">
                    <div className="text-[10px] text-emerald-300 font-bold">Pocket Cash</div>
                    <div className="text-base font-black text-white mt-0.5">
                      +${splitSim.spendDollars.toFixed(2)}
                    </div>
                    <div className="text-[9px] text-white/70">{spendPercent}%</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/15">
                    <div className="text-[10px] text-indigo-300 font-bold">Giving Jar</div>
                    <div className="text-base font-black text-white mt-0.5">
                      +${splitSim.giveDollars.toFixed(2)}
                    </div>
                    <div className="text-[9px] text-white/70">{givePercent}%</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: KID GOALS & WALLETS */}
          {activeTab === 'goals' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-white">
                    Household Savings Goals & Wallets
                  </h4>
                  <p className="text-xs text-slate-500">
                    Each kid's real-time savings milestone and 3-jar wallet balances.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {database.kids.map((k) => {
                  const target = k.savingsGoalTarget || 50;
                  const current = k.savingsGoalCurrent ?? Number(((k.stars || 0) * currentRatio * 0.6).toFixed(2));
                  const stats = calculateGoalStats(current, target);
                  const save = k.savingsBucketSave ?? current;
                  const spend = k.savingsBucketSpend ?? Number(((k.stars || 0) * currentRatio * 0.3).toFixed(2));
                  const give = k.savingsBucketGive ?? Number(((k.stars || 0) * currentRatio * 0.1).toFixed(2));

                  return (
                    <div
                      key={k.id}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-slate-700 flex items-center justify-center text-xl">
                            {k.avatar}
                          </div>
                          <div>
                            <h5 className="font-black text-sm text-slate-900 dark:text-white">
                              {k.name}
                            </h5>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              Goal: {k.savingsGoalEmoji || '🎯'} {k.savingsGoalTitle || 'Savings Milestone'}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-xs font-black text-amber-950 dark:text-amber-300">
                            ${current.toFixed(2)} / ${target.toFixed(2)}
                          </div>
                          <div className="text-[10px] font-bold text-emerald-600">
                            {stats.percentage}% Saved
                          </div>
                        </div>
                      </div>

                      {/* Goal Bar */}
                      <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full"
                          style={{ width: `${stats.percentage}%` }}
                        />
                      </div>

                      {/* 3 Buckets Mini Badges */}
                      <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                        <div className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <span className="text-[10px] font-bold text-slate-400 block">Goal Save</span>
                          <span className="font-black text-amber-900 dark:text-amber-300">${save.toFixed(2)}</span>
                        </div>
                        <div className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <span className="text-[10px] font-bold text-slate-400 block">Pocket Spend</span>
                          <span className="font-black text-emerald-900 dark:text-emerald-300">${spend.toFixed(2)}</span>
                        </div>
                        <div className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <span className="text-[10px] font-bold text-slate-400 block">Giving Jar</span>
                          <span className="font-black text-indigo-900 dark:text-indigo-300">${give.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: 1-CLICK JSON SYNC */}
          {activeTab === 'json' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-white">
                    Offline / Manual JSON Export
                  </h4>
                  <p className="text-xs text-slate-500">
                    Pre-formatted payload ready for Kid-Coin's Settings &gt; Import Quests modal.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyJson}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-black hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedJson ? 'Copied!' : 'Copy JSON'}</span>
                  </button>
                  <button
                    onClick={handleDownloadJson}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-amber-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              </div>

              <div className="relative">
                <pre className="p-4 bg-slate-900 text-amber-300 font-mono text-xs rounded-2xl max-h-64 overflow-y-auto border border-slate-800 select-all">
                  {jsonString}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 5: DOCKER COMPOSE & PI STACK */}
          {activeTab === 'docker' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-white">
                    Unified Family OS Stack (docker-compose.yml)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Run Chore Quest (port 3000) and Kid-Coin (port 3001) seamlessly on Raspberry Pi / Portainer.
                  </p>
                </div>
                <button
                  onClick={handleCopyCompose}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-black hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  {copiedCompose ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCompose ? 'Copied YAML!' : 'Copy Compose'}</span>
                </button>
              </div>

              <pre className="p-4 bg-slate-950 text-emerald-400 font-mono text-xs rounded-2xl max-h-72 overflow-y-auto border border-slate-800 select-all">
                {DOCKER_COMPOSE_SNIPPET}
              </pre>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-500" />
            <span>Chore Quest ↔ Kid-Coin Unified Integration</span>
          </div>
          <button
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black text-xs hover:bg-slate-800 active:scale-95 cursor-pointer shadow-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
