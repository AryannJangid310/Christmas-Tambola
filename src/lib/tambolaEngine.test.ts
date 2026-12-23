import { describe, expect, it } from 'vitest';
import {
  generateTambolaTicket,
  getRowNumbers,
  maskEmployeeId,
  validateClaim,
  validateTicketStructure,
} from './tambolaEngine';
import type { TambolaGrid } from '../types/tambola';

describe('Tambola ticket generator', () => {
  it('generates 1,500 valid unique tickets satisfying every Indian Tambola invariant', () => {
    const hashes = new Set<string>();

    for (let i = 0; i < 1500; i++) {
      const ticket = generateTambolaTicket();
      const check = validateTicketStructure(ticket.grid);
      expect(check.valid, `Ticket #${i + 1} invalid: ${check.errors.join('; ')}`).toBe(true);
      expect(ticket.numbers).toHaveLength(15);
      expect(hashes.has(ticket.gridHash)).toBe(false);
      hashes.add(ticket.gridHash);
    }

    expect(hashes.size).toBe(1500);
  });
});

describe('Claim validation logic', () => {
  const sampleGrid: TambolaGrid = [
    [2, null, 24, null, 45, null, 61, null, 82],
    [null, 14, null, 33, null, 52, null, 74, 88],
    [7, null, 29, null, 48, 59, null, null, 90],
  ];

  it('validates Early Five strictly', () => {
    expect(validateClaim(sampleGrid, [2, 24, 45, 61], 'early_five').valid).toBe(false);
    expect(validateClaim(sampleGrid, [2, 24, 45, 61, 90], 'early_five').valid).toBe(true);
  });

  it('validates Top, Middle, and Bottom lines', () => {
    const top = getRowNumbers(sampleGrid, 0);
    const mid = getRowNumbers(sampleGrid, 1);
    const bot = getRowNumbers(sampleGrid, 2);

    expect(validateClaim(sampleGrid, top.slice(0, 4), 'top_line').valid).toBe(false);
    expect(validateClaim(sampleGrid, top, 'top_line').valid).toBe(true);

    expect(validateClaim(sampleGrid, mid, 'middle_line').valid).toBe(true);
    expect(validateClaim(sampleGrid, bot, 'bottom_line').valid).toBe(true);
  });

  it('validates Full House only when all 15 numbers are called', () => {
    const all15 = [2, 24, 45, 61, 82, 14, 33, 52, 74, 88, 7, 29, 48, 59, 90];
    expect(validateClaim(sampleGrid, all15.slice(0, 14), 'full_house').valid).toBe(false);
    expect(validateClaim(sampleGrid, all15, 'full_house').valid).toBe(true);
  });

  it('masks employee IDs cleanly for the public winner board', () => {
    expect(maskEmployeeId('EMP-10425')).toBe('EMP****25');
    expect(maskEmployeeId('A12')).toBe('***');
  });
});
