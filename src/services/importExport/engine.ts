import type { BaseDoc, CreateInput } from '@/types/common';
import type { ColumnDef, EntityIO, ImportPreview, RawRecord, RowError } from './types';

// SheetJS is loaded on demand (dynamic import) so it stays off the initial bundle.
async function downloadWorkbook(
  rows: (string | number)[][],
  sheetName: string,
  filename: string,
): Promise<void> {
  const XLSX = await import('xlsx');
  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, filename);
}

/** Export an entity's data to an .xlsx download. */
export async function exportEntity<T extends BaseDoc>(io: EntityIO<T>, items: T[]): Promise<void> {
  const header = io.columns.map((c) => c.header);
  await downloadWorkbook([header, ...items.map(io.toRow)], io.key, `wealth-tracker-${io.key}.xlsx`);
}

/** Download a header + example template for an entity. */
export async function downloadTemplate<T extends BaseDoc>(io: EntityIO<T>): Promise<void> {
  const header = io.columns.map((c) => c.header);
  const example = io.columns.map((c) => c.example);
  await downloadWorkbook([header, example], io.key, `wealth-tracker-${io.key}-template.xlsx`);
}

/** Parse the first sheet of a spreadsheet file into header-keyed records. */
export async function readRecords(file: File): Promise<RawRecord[]> {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  const worksheet = firstSheet ? workbook.Sheets[firstSheet] : undefined;
  if (!worksheet) return [];
  return XLSX.utils.sheet_to_json<RawRecord>(worksheet, { defval: '', raw: false });
}

type CellResult =
  | { ok: true; value: string | number }
  | { ok: false; error: Omit<RowError, 'row'> };

function validateCell(col: ColumnDef, raw: string | number): CellResult {
  const str = String(raw ?? '').trim();

  if (str === '') {
    if (col.required) {
      return { ok: false, error: { messageKey: 'importExport.errors.required', params: { column: col.header } } };
    }
    return { ok: true, value: '' };
  }

  switch (col.type) {
    case 'number': {
      const n = Number(str);
      if (Number.isNaN(n)) {
        return { ok: false, error: { messageKey: 'importExport.errors.number', params: { column: col.header } } };
      }
      return { ok: true, value: n };
    }
    case 'enum': {
      if (!col.enumValues?.includes(str)) {
        return {
          ok: false,
          error: {
            messageKey: 'importExport.errors.enum',
            params: { column: col.header, values: (col.enumValues ?? []).join(', ') },
          },
        };
      }
      return { ok: true, value: str };
    }
    case 'date': {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        return { ok: false, error: { messageKey: 'importExport.errors.date', params: { column: col.header } } };
      }
      return { ok: true, value: str };
    }
    case 'month': {
      if (!/^\d{4}-\d{2}$/.test(str)) {
        return { ok: false, error: { messageKey: 'importExport.errors.month', params: { column: col.header } } };
      }
      return { ok: true, value: str };
    }
    default:
      return { ok: true, value: str };
  }
}

/** Validate parsed records against an entity schema and build an import preview. */
export function buildPreview<T extends BaseDoc>(
  io: EntityIO<T>,
  records: RawRecord[],
): ImportPreview<T> {
  const valid: CreateInput<T>[] = [];
  const errors: RowError[] = [];

  records.forEach((record, index) => {
    const row = index + 1;
    const coerced: RawRecord = {};
    let rowOk = true;

    for (const col of io.columns) {
      const result = validateCell(col, record[col.header] ?? '');
      if (result.ok) {
        coerced[col.header] = result.value;
      } else {
        errors.push({ row, ...result.error });
        rowOk = false;
      }
    }

    if (rowOk) {
      try {
        valid.push(io.fromRecord(coerced));
      } catch {
        errors.push({ row, messageKey: 'importExport.errors.invalid' });
      }
    }
  });

  return { valid, errors, total: records.length };
}
