import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Currency } from '../../common/enums/currency.enum';
import { SettingsService } from './settings.service';

export interface FxRate {
  /** PKR for 1 unit of the currency */
  rate: number;
  source: 'live' | 'manual' | 'fixed';
}

export interface LiveRates {
  /** PKR for 1 unit of each currency */
  rates: Record<string, number>;
  fetchedAt: string | null;
  /** When the provider last updated its rates */
  providerUpdatedAt: string | null;
  error?: string;
}

const CACHE_MS = 60 * 60 * 1000; // provider updates daily; 1 hour is plenty
const round4 = (v: number) => Math.round(v * 10000) / 10000;

/**
 * Exchange rates to PKR.
 * 1. Live: open.er-api.com (free, no key; only the currency codes are sent).
 * 2. Fallback: the manual rate saved in Settings.
 * Each task stores the rate it was created with, so later rate changes
 * never alter old tasks.
 */
@Injectable()
export class FxService {
  private readonly logger = new Logger('FxService');
  private cache: { at: number; data: LiveRates } | null = null;
  private inflight: Promise<LiveRates> | null = null;

  constructor(private readonly settings: SettingsService) {}

  private get liveEnabled() {
    return (process.env.FX_LIVE_RATES ?? 'true').toLowerCase() !== 'false';
  }

  private get apiUrl() {
    return process.env.FX_API_URL || 'https://open.er-api.com/v6/latest/PKR';
  }

  /** Live rates (cached). Never throws; returns an error message instead. */
  async liveRates(): Promise<LiveRates> {
    if (!this.liveEnabled) return { rates: {}, fetchedAt: null, providerUpdatedAt: null, error: 'Live rates are turned off (FX_LIVE_RATES=false)' };
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.data;
    if (this.inflight) return this.inflight;

    this.inflight = (async () => {
      try {
        const res = await fetch(this.apiUrl, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = (await res.json()) as { result?: string; rates?: Record<string, number>; time_last_update_utc?: string };
        if (body.result !== 'success' || !body.rates) throw new Error('Unexpected response');
        const rates: Record<string, number> = {};
        for (const cur of Object.values(Currency)) {
          const perPkr = body.rates[cur]; // units of `cur` for 1 PKR
          if (perPkr && perPkr > 0) rates[cur] = round4(1 / perPkr);
        }
        rates.PKR = 1;
        const data: LiveRates = {
          rates,
          fetchedAt: new Date().toISOString(),
          providerUpdatedAt: body.time_last_update_utc ? new Date(body.time_last_update_utc).toISOString() : null,
        };
        this.cache = { at: Date.now(), data };
        return data;
      } catch (err) {
        const msg = (err as Error).message;
        this.logger.warn(`Live exchange rates unavailable: ${msg}`);
        // Keep serving the last good rates if we have them.
        if (this.cache) return { ...this.cache.data, error: msg };
        return { rates: {}, fetchedAt: null, providerUpdatedAt: null, error: msg };
      } finally {
        this.inflight = null;
      }
    })();
    return this.inflight;
  }

  /** Rate to use right now for a new task / payment. Throws 400 if none is known. */
  async rateFor(currency: Currency | string): Promise<FxRate> {
    if (currency === Currency.PKR) return { rate: 1, source: 'fixed' };
    const live = await this.liveRates();
    if (live.rates[currency]) return { rate: live.rates[currency], source: 'live' };
    const manual = (await this.settings.getAll()).exchangeRates[currency];
    if (manual) return { rate: manual, source: 'manual' };
    throw new BadRequestException(
      `No exchange rate for ${currency}: live rates are unavailable and none is set in Settings.`,
    );
  }
}
