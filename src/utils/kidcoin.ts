import { KidCoinWebhookEvent, KidProfile } from '../types';

export interface SplitBreakdown {
  totalDollars: number;
  saveDollars: number;
  spendDollars: number;
  giveDollars: number;
}

/**
 * Calculates Save / Spend / Give bucket distribution for a given amount of star points.
 */
export function calculateKidCoinSplit(
  stars: number,
  ratio: number = 0.10,
  savePercent: number = 60,
  spendPercent: number = 30,
  givePercent: number = 10
): SplitBreakdown {
  const totalDollars = Math.max(0, Number((stars * ratio).toFixed(2)));
  const normalizedSum = savePercent + spendPercent + givePercent || 100;
  
  const saveFraction = savePercent / normalizedSum;
  const spendFraction = spendPercent / normalizedSum;
  const giveFraction = givePercent / normalizedSum;

  const saveDollars = Number((totalDollars * saveFraction).toFixed(2));
  const spendDollars = Number((totalDollars * spendFraction).toFixed(2));
  // Remainder to give to ensure pennies always add up exactly
  const giveDollars = Number(Math.max(0, totalDollars - saveDollars - spendDollars).toFixed(2));

  return {
    totalDollars,
    saveDollars,
    spendDollars,
    giveDollars,
  };
}

/**
 * Calculates progress towards a savings goal.
 */
export function calculateGoalStats(current: number = 0, target: number = 1) {
  const safeTarget = Math.max(0.5, target);
  const percentage = Math.min(100, Math.round((current / safeTarget) * 100));
  const remaining = Math.max(0, Number((safeTarget - current).toFixed(2)));
  return {
    percentage,
    remaining,
    isReached: current >= safeTarget,
  };
}

/**
 * Estimates how many average quests are needed to unlock the remaining goal amount.
 */
export function estimateQuestsRemaining(remainingDollars: number, ratio: number = 0.10, avgStarsPerQuest: number = 4) {
  if (remainingDollars <= 0) return 0;
  const starsNeeded = remainingDollars / ratio;
  return Math.ceil(starsNeeded / avgStarsPerQuest);
}

// Local storage key for KidCoin event history
const EVENT_HISTORY_KEY = 'chorequest_kidcoin_events';

export function getStoredKidCoinEvents(): KidCoinWebhookEvent[] {
  try {
    const raw = localStorage.getItem(EVENT_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function recordKidCoinEvent(event: KidCoinWebhookEvent) {
  try {
    const existing = getStoredKidCoinEvents();
    const updated = [event, ...existing.slice(0, 49)]; // keep latest 50
    localStorage.setItem(EVENT_HISTORY_KEY, JSON.stringify(updated));
  } catch {}
}

/**
 * Dispatches an automated event webhook to the Kid-Coin server or internal proxy.
 */
export async function sendKidCoinWebhook(
  event: Omit<KidCoinWebhookEvent, 'id' | 'timestamp' | 'status'>,
  vaultUrl?: string
): Promise<KidCoinWebhookEvent> {
  const fullEvent: KidCoinWebhookEvent = {
    ...event,
    id: `ev-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
    status: 'dispatched',
  };

  const targetUrl = (vaultUrl || 'http://localhost:3001').replace(/\/$/, '');

  try {
    // Send event through Chore Quest backend proxy / direct dispatch
    const response = await fetch('/api/kidcoin/dispatch-event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        vaultUrl: targetUrl,
        event: fullEvent,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      fullEvent.status = data.success ? 'success' : 'offline_queued';
      fullEvent.statusCode = response.status;
      fullEvent.responseMessage = data.message || 'Dispatched successfully';
    } else {
      fullEvent.status = 'offline_queued';
      fullEvent.statusCode = response.status;
      fullEvent.responseMessage = `Kid-Coin server responded with HTTP ${response.status}`;
    }
  } catch (err: any) {
    fullEvent.status = 'simulated';
    fullEvent.responseMessage = 'Dispatched in local mode (Kid-Coin vault not currently online on LAN)';
  }

  recordKidCoinEvent(fullEvent);
  return fullEvent;
}
