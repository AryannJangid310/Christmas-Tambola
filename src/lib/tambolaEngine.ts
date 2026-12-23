import type { PrizeRuleKey, TambolaGrid } from '../types/tambola';

export interface GeneratedTicket {
  grid: TambolaGrid;
  numbers: number[];
  gridHash: string;
}

export interface TicketValidationResult {
  valid: boolean;
  errors: string[];
}

export interface ClaimValidationResult {
  valid: boolean;
  reason: string;
  requiredNumbers: number[];
  matchedNumbers: number[];
  missingNumbers: number[];
}

/** Authentic Indian Tambola column value boundaries (1-9, 10-19, ..., 80-90) */
export function getColumnRange(colIndex: number): [number, number] {
  if (colIndex === 0) return [1, 9];
  if (colIndex === 8) return [80, 90];
  const min = colIndex * 10;
  return [min, min + 9];
}

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Secure browser-safe random float in [0, 1) */
function cryptoRandom(): number {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] / 0x100000000;
  }
  return Math.random();
}

/** Canonical fingerprint string for uniqueness across 1,500+ players */
export function computeCanonicalGridHash(numbers: number[]): string {
  const sorted = [...numbers].sort((a, b) => a - b);
  return sorted.join('-');
}

/**
 * Generates an authentic 3x9 Indian Tambola / Housie ticket:
 * - Exactly 15 unique numbers (1–90)
 * - Exactly 5 numbers in each of the 3 rows
 * - 1, 2, or 3 numbers in each of the 9 columns (never empty)
 * - Numbers follow strict column bands (1–9, 10–19, ..., 80–90)
 * - Numbers inside each column are sorted strictly ascending top-to-bottom
 */
export function generateTambolaTicket(rng: () => number = cryptoRandom): GeneratedTicket {
  const maxAttempts = 200;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // 1. Distribute 15 counts across 9 columns with each column holding 1..3
    const colCounts = [1, 1, 1, 1, 1, 1, 1, 1, 1];
    let remaining = 6;
    while (remaining > 0) {
      const col = Math.floor(rng() * 9);
      if (colCounts[col] < 3) {
        colCounts[col]++;
        remaining--;
      }
    }

    // 2. Build binary 3x9 occupancy matrix ensuring each row gets exactly 5
    const occupied: boolean[][] = [
      Array(9).fill(false),
      Array(9).fill(false),
      Array(9).fill(false),
    ];
    const rowCounts = [0, 0, 0];
    let failed = false;

    // Assign size-3 columns first, then size-2, then size-1 for guaranteed balance
    for (const targetCount of [3, 2, 1]) {
      const cols = shuffleInPlace(
        colCounts
          .map((count, idx) => ({ count, idx }))
          .filter((c) => c.count === targetCount)
          .map((c) => c.idx),
        rng
      );

      for (const col of cols) {
        if (targetCount === 3) {
          for (let r = 0; r < 3; r++) {
            occupied[r][col] = true;
            rowCounts[r]++;
          }
        } else {
          const candidates = [0, 1, 2].filter((r) => rowCounts[r] < 5);
          if (candidates.length < targetCount) {
            failed = true;
            break;
          }
          // Prefer rows with lower fill count so layout succeeds on first try
          candidates.sort((a, b) => {
            if (rowCounts[a] !== rowCounts[b]) return rowCounts[a] - rowCounts[b];
            return rng() - 0.5;
          });
          for (let k = 0; k < targetCount; k++) {
            const row = candidates[k];
            occupied[row][col] = true;
            rowCounts[row]++;
          }
        }
      }
      if (failed) break;
    }

    if (failed || rowCounts.some((c) => c !== 5)) continue;

    // 3. Populate each column with sorted random numbers from its authentic range
    const grid: TambolaGrid = [
      Array(9).fill(null),
      Array(9).fill(null),
      Array(9).fill(null),
    ];
    const numbers: number[] = [];

    for (let col = 0; col < 9; col++) {
      const [min, max] = getColumnRange(col);
      const pool: number[] = [];
      for (let n = min; n <= max; n++) pool.push(n);
      shuffleInPlace(pool, rng);
      const picked = pool.slice(0, colCounts[col]).sort((a, b) => a - b);

      let pIdx = 0;
      for (let row = 0; row < 3; row++) {
        if (occupied[row][col]) {
          const val = picked[pIdx++];
          grid[row][col] = val;
          numbers.push(val);
        }
      }
    }

    numbers.sort((a, b) => a - b);
    const gridHash = computeCanonicalGridHash(numbers);
    return { grid, numbers, gridHash };
  }

  throw new Error('Failed to generate a valid Tambola ticket.');
}

/** Verifies every structural rule of a 3x9 Indian Tambola ticket */
export function validateTicketStructure(grid: TambolaGrid): TicketValidationResult {
  const errors: string[] = [];

  if (grid.length !== 3 || grid.some((row) => row.length !== 9)) {
    return { valid: false, errors: ['Ticket must be exactly 3 rows by 9 columns.'] };
  }

  const seen = new Set<number>();
  for (let r = 0; r < 3; r++) {
    const rowNums = grid[r].filter((cell): cell is number => cell !== null);
    if (rowNums.length !== 5) {
      errors.push(`Row ${r + 1} has ${rowNums.length} numbers instead of 5.`);
    }
    for (const n of rowNums) {
      if (!Number.isInteger(n) || n < 1 || n > 90) {
        errors.push(`Invalid number ${n} found in row ${r + 1}.`);
      }
      if (seen.has(n)) {
        errors.push(`Duplicate number ${n} found on ticket.`);
      }
      seen.add(n);
    }
  }

  if (seen.size !== 15) {
    errors.push(`Ticket must contain exactly 15 unique numbers (found ${seen.size}).`);
  }

  for (let c = 0; c < 9; c++) {
    const [min, max] = getColumnRange(c);
    const colNums = [0, 1, 2]
      .map((r) => grid[r][c])
      .filter((v): v is number => v !== null);

    if (colNums.length < 1 || colNums.length > 3) {
      errors.push(`Column ${c + 1} must contain 1 to 3 numbers (found ${colNums.length}).`);
    }
    for (let i = 0; i < colNums.length; i++) {
      if (colNums[i] < min || colNums[i] > max) {
        errors.push(`Column ${c + 1} value ${colNums[i]} is outside [${min}, ${max}].`);
      }
      if (i > 0 && colNums[i] <= colNums[i - 1]) {
        errors.push(`Column ${c + 1} values are not strictly ascending.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function getRowNumbers(grid: TambolaGrid, rowIndex: 0 | 1 | 2): number[] {
  return grid[rowIndex].filter((v): v is number => v !== null);
}

export function getAllTicketNumbers(grid: TambolaGrid): number[] {
  return [...getRowNumbers(grid, 0), ...getRowNumbers(grid, 1), ...getRowNumbers(grid, 2)].sort(
    (a, b) => a - b
  );
}

export function getRuleRequiredNumbers(grid: TambolaGrid, ruleKey: PrizeRuleKey): number[] {
  switch (ruleKey) {
    case 'early_five':
    case 'full_house':
      return getAllTicketNumbers(grid);
    case 'top_line':
      return getRowNumbers(grid, 0);
    case 'middle_line':
      return getRowNumbers(grid, 1);
    case 'bottom_line':
      return getRowNumbers(grid, 2);
  }
}

export function getRuleProgress(
  grid: TambolaGrid,
  calledSet: Set<number>,
  ruleKey: PrizeRuleKey
): { matched: number; total: number; ready: boolean } {
  if (ruleKey === 'early_five') {
    const all = getAllTicketNumbers(grid);
    const matched = all.filter((n) => calledSet.has(n)).length;
    return { matched: Math.min(matched, 5), total: 5, ready: matched >= 5 };
  }
  const req = getRuleRequiredNumbers(grid, ruleKey);
  const matched = req.filter((n) => calledSet.has(n)).length;
  return { matched, total: req.length, ready: req.length > 0 && matched === req.length };
}

/** Validates a winning claim against exact called numbers (mirrors SQL RPC) */
export function validateClaim(
  grid: TambolaGrid,
  calledNumbers: number[],
  ruleKey: PrizeRuleKey
): ClaimValidationResult {
  const calledSet = new Set(calledNumbers);

  if (ruleKey === 'early_five') {
    const all = getAllTicketNumbers(grid);
    const matched = all.filter((n) => calledSet.has(n));
    const valid = matched.length >= 5;
    return {
      valid,
      reason: valid
        ? `Verified: ${matched.length} numbers on ticket have been called.`
        : `Not yet eligible: only ${matched.length} of 5 required numbers have been called.`,
      requiredNumbers: all,
      matchedNumbers: matched,
      missingNumbers: [],
    };
  }

  const required = getRuleRequiredNumbers(grid, ruleKey);
  const matched = required.filter((n) => calledSet.has(n));
  const missing = required.filter((n) => !calledSet.has(n));
  const valid = required.length > 0 && missing.length === 0;

  return {
    valid,
    reason: valid
      ? `Verified: all ${required.length} required numbers have been called.`
      : `Claim rejected: ${missing.length} required number(s) not yet called (${missing.join(', ')}).`,
    requiredNumbers: required,
    matchedNumbers: matched,
    missingNumbers: missing,
  };
}

export function maskEmployeeId(empId: string): string {
  const clean = empId.trim();
  if (clean.length <= 4) return '*'.repeat(clean.length);
  return `${clean.slice(0, 3)}${'*'.repeat(Math.max(clean.length - 5, 2))}${clean.slice(-2)}`;
}

export function formatTicketCode(sequenceNumber: number): string {
  const padded = String(sequenceNumber).padStart(4, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 3; i++) {
    suffix += chars[Math.floor(cryptoRandom() * chars.length)];
  }
  return `MCT-26-${padded}-${suffix}`;
}

export async function sha256Hex(value: string): Promise<string> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const encoded = new TextEncoder().encode(value);
    const buf = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Minimal deterministic fallback for non-secure test contexts
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
