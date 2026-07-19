import Papa from "papaparse";
import { Transaction } from "./types";
import { genId } from "./store";

const DATE_KEYS = ["date", "transaction date", "posted date", "posting date"];
const DESC_KEYS = ["description", "memo", "payee", "name", "details"];
const AMOUNT_KEYS = ["amount", "transaction amount"];
const DEBIT_KEYS = ["debit", "withdrawal"];
const CREDIT_KEYS = ["credit", "deposit"];

function normalizeHeader(h: string) {
  return h.trim().toLowerCase();
}

function findKey(headers: string[], candidates: string[]): string | undefined {
  return headers.find((h) => candidates.includes(normalizeHeader(h)));
}

export type CsvParseResult = {
  transactions: Transaction[];
  skippedRows: number;
  detectedColumns: { date?: string; description?: string; amount?: string; debit?: string; credit?: string };
};

export function parseBankCsv(fileText: string): CsvParseResult {
  const parsed = Papa.parse<Record<string, string>>(fileText, {
    header: true,
    skipEmptyLines: true,
  });

  const headers = parsed.meta.fields ?? [];
  const dateKey = findKey(headers, DATE_KEYS);
  const descKey = findKey(headers, DESC_KEYS);
  const amountKey = findKey(headers, AMOUNT_KEYS);
  const debitKey = findKey(headers, DEBIT_KEYS);
  const creditKey = findKey(headers, CREDIT_KEYS);

  const transactions: Transaction[] = [];
  let skippedRows = 0;

  for (const row of parsed.data) {
    const dateRaw = dateKey ? row[dateKey] : undefined;
    const description = descKey ? row[descKey] : "";
    let amount: number | undefined;

    if (amountKey && row[amountKey] !== undefined && row[amountKey] !== "") {
      amount = Number(row[amountKey].replace(/[^0-9.-]/g, ""));
    } else if (debitKey || creditKey) {
      const debit = debitKey && row[debitKey] ? Number(row[debitKey].replace(/[^0-9.-]/g, "")) : 0;
      const credit = creditKey && row[creditKey] ? Number(row[creditKey].replace(/[^0-9.-]/g, "")) : 0;
      amount = credit - debit;
    }

    const date = dateRaw ? new Date(dateRaw) : undefined;

    if (!date || isNaN(date.getTime()) || amount === undefined || isNaN(amount)) {
      skippedRows++;
      continue;
    }

    transactions.push({
      id: genId(),
      date: date.toISOString().slice(0, 10),
      description: description || "(no description)",
      amount,
    });
  }

  return {
    transactions,
    skippedRows,
    detectedColumns: { date: dateKey, description: descKey, amount: amountKey, debit: debitKey, credit: creditKey },
  };
}
