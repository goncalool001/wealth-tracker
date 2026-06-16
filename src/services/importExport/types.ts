import type { BaseDoc, CreateInput } from '@/types/common';
import type { CrudService } from '@/services/data/createCrudService';

export type ColumnType = 'string' | 'number' | 'enum' | 'date' | 'month';

export interface ColumnDef {
  /** Header text in the spreadsheet. */
  header: string;
  type: ColumnType;
  required: boolean;
  enumValues?: readonly string[];
  /** Example value used in downloadable templates. */
  example: string | number;
}

export type ImportErrorKey =
  | 'importExport.errors.required'
  | 'importExport.errors.number'
  | 'importExport.errors.enum'
  | 'importExport.errors.date'
  | 'importExport.errors.month'
  | 'importExport.errors.invalid';

export interface RowError {
  /** 1-based data row (excludes the header). */
  row: number;
  messageKey: ImportErrorKey;
  params?: Record<string, string | number>;
}

export interface ImportPreview<T extends BaseDoc> {
  valid: CreateInput<T>[];
  errors: RowError[];
  total: number;
}

/** A coerced spreadsheet row keyed by header. */
export type RawRecord = Record<string, string | number>;

/** Describes how one entity maps to/from a spreadsheet. */
export type EntityLabelKey = 'nav.accounts' | 'nav.portfolio' | 'nav.goals' | 'nav.monthly';

export interface EntityIO<T extends BaseDoc> {
  key: string;
  /** i18n key for the entity label. */
  labelKey: EntityLabelKey;
  columns: ColumnDef[];
  /** Row values in column order, for export. */
  toRow: (item: T) => (string | number)[];
  /** A validated record → a create payload. */
  fromRecord: (record: RawRecord) => CreateInput<T>;
  /** Returns the document id for fixed-id upserts (e.g. monthly), or null to auto-create. */
  idFor: (input: CreateInput<T>) => string | null;
  /** The CRUD service used to write imported rows. */
  service: CrudService<T>;
}
