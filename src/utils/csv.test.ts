import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from '@/utils/csv';

describe('toCsv', () => {
  const columns = [
    { header: 'Name', value: (row: { name: string; count: number | null }) => row.name },
    { header: 'Count', value: (row: { name: string; count: number | null }) => row.count },
  ];

  it('adds a BOM, CRLF line endings and quotes cells that need it', () => {
    const csv = toCsv([{ name: 'Doe, "Jo"', count: 2 }], columns);
    expect(csv).toBe('\uFEFFName,Count\r\n"Doe, ""Jo""",2\r\n');
  });

  it('neutralises spreadsheet formulas', () => {
    const csv = toCsv([{ name: '=HYPERLINK("x")', count: null }], columns);
    expect(csv).toContain(`"'=HYPERLINK(""x"")",`);
    expect(toCsv([{ name: '+60123', count: null }], columns)).toContain("'+60123,");
  });
});

describe('parseCsv', () => {
  it('parses quotes, escaped quotes, embedded newlines and CRLF', () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\n"multi\nline",z')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
      ['multi\nline', 'z'],
    ]);
  });

  it('drops blank lines', () => {
    expect(parseCsv('a\n\n,\nb\n')).toEqual([['a'], ['b']]);
  });

  it('round-trips toCsv output', () => {
    const columns = [{ header: 'Name', value: (row: { name: string }) => row.name }];
    expect(parseCsv(toCsv([{ name: 'A "quoted", name' }], columns))).toEqual([
      ['Name'],
      ['A "quoted", name'],
    ]);
  });
});
