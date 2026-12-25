import type { StockItem } from '../../types/trading.ts';
import { BANKING_STOCKS } from './banking.ts';
import { FINANCE_STOCKS } from './finance.ts';
import { STEEL_STOCKS } from './steel.ts';
import { GOLD_STOCKS } from './gold.ts';
import { IT_STOCKS } from './it.ts';
import { ENERGY_STOCKS } from './energy.ts';
import { AUTO_STOCKS } from './auto.ts';
import { FMCG_STOCKS } from './fmcg.ts';
import { PHARMA_STOCKS } from './pharma.ts';
import { INFRA_TELECOM_STOCKS } from './infraTelecom.ts';

export interface SectorModule {
  id: string;
  label: string;
  stocks: StockItem[];
}

export const SECTOR_MODULES: SectorModule[] = [
  { id: 'Banking', label: 'Banking', stocks: BANKING_STOCKS },
  { id: 'Finance', label: 'Finance', stocks: FINANCE_STOCKS },
  { id: 'Steel', label: 'Steel', stocks: STEEL_STOCKS },
  { id: 'Gold', label: 'Gold', stocks: GOLD_STOCKS },
  { id: 'IT Services', label: 'IT Services', stocks: IT_STOCKS },
  { id: 'Energy & Power', label: 'Energy & Power', stocks: ENERGY_STOCKS },
  { id: 'Auto', label: 'Auto', stocks: AUTO_STOCKS },
  { id: 'FMCG', label: 'FMCG', stocks: FMCG_STOCKS },
  { id: 'Pharma', label: 'Pharma', stocks: PHARMA_STOCKS },
  {
    id: 'Infra & Telecom',
    label: 'Infra & Telecom',
    stocks: INFRA_TELECOM_STOCKS,
  },
];

export const ALL_SECTOR_NAMES: string[] = SECTOR_MODULES.map((m) => m.label);

export const ALL_BLUECHIP_STOCKS: StockItem[] = SECTOR_MODULES.flatMap(
  (m) => m.stocks
);

export { NIFTY_50_SYMBOLS, isNifty50Stock } from './nifty50.ts';
