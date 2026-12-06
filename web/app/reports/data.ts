// Build-time access to public/data/reports.json (written by scripts/prepare-data.mjs).
import { readFileSync } from "node:fs";
import path from "node:path";

export interface MetricStats {
  start: number;
  end: number;
  avg: number;
  min: number;
  max: number;
  prevAvg: number | null;
}

export interface SideReport {
  metrics: { ni: MetricStats; hhi: MetricStats; nn: MetricStats; count: MetricStats };
  topHosts: { asn: string; name: string; shareEnd: number; shareStart: number }[];
  series: { ni: number[]; hhi: number[]; nn: number[] };
}

export interface MonthReport {
  month: string;
  label: string;
  days: number;
  daysInMonth: number;
  from: string;
  to: string;
  staleDays: number;
  previous: string | null;
  bitcoin: SideReport;
  tor: SideReport;
  events: { date: string; network: "bitcoin" | "tor"; kind: string; tone: string; title: string }[];
  summary: string[];
}

export function loadReports(): MonthReport[] {
  const file = path.join(process.cwd(), "public", "data", "reports.json");
  return JSON.parse(readFileSync(file, "utf-8")) as MonthReport[];
}
