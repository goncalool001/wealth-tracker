import { useRef, useState, type ChangeEvent } from 'react';
import { Download, FileDown, Upload, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { useCurrentUid } from '@/hooks/useCurrentUid';
import { queryClient } from '@/services/queryClient';
import { toast } from '@/store/toastStore';
import {
  buildPreview,
  downloadTemplate,
  exportEntity,
  readRecords,
} from '@/services/importExport/engine';
import type { EntityIO, ImportPreview } from '@/services/importExport/types';
import type { BaseDoc } from '@/types/common';

interface EntitySectionProps<T extends BaseDoc> {
  io: EntityIO<T>;
  data: T[];
}

export function EntitySection<T extends BaseDoc>({ io, data }: EntitySectionProps<T>) {
  const { t } = useTranslation();
  const uid = useCurrentUid();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ImportPreview<T> | null>(null);
  const [importing, setImporting] = useState(false);

  const handleExport = () => {
    if (data.length === 0) {
      toast.info(t('importExport.exportEmpty'));
      return;
    }
    void exportEntity(io, data);
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const records = await readRecords(file);
      setPreview(buildPreview(io, records));
    } catch {
      toast.error(t('importExport.importError'));
    }
  };

  const handleConfirm = async () => {
    if (!preview || !uid) return;
    setImporting(true);
    try {
      for (const input of preview.valid) {
        const id = io.idFor(input);
        if (id) await io.service.set(uid, id, input);
        else await io.service.create(uid, input);
      }
      await queryClient.invalidateQueries();
      toast.success(t('importExport.imported', { count: preview.valid.length }));
      setPreview(null);
    } catch {
      toast.error(t('importExport.importError'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface-2/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-content">{t(io.labelKey)}</p>
          <p className="text-xs text-content-muted">{t('importExport.rows', { count: data.length })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" />
            {t('importExport.export')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void downloadTemplate(io)}>
            <FileDown className="h-4 w-4" />
            {t('importExport.template')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" />
            {t('importExport.import')}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFile}
          />
        </div>
      </div>

      {preview && (
        <div className="mt-4 rounded-lg border border-border bg-surface p-3 animate-fade-in">
          <p className="mb-2 text-sm font-semibold text-content">{t('importExport.preview')}</p>
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 text-positive">
              <CheckCircle2 className="h-4 w-4" />
              {t('importExport.validRows', { count: preview.valid.length })}
            </span>
            {preview.errors.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-negative">
                <AlertCircle className="h-4 w-4" />
                {t('importExport.errorRows', { count: preview.errors.length })}
              </span>
            )}
          </div>

          {preview.errors.length > 0 && (
            <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto text-xs text-content-muted">
              {preview.errors.slice(0, 20).map((err, i) => (
                <li key={i}>
                  <span className="font-medium text-content">
                    {t('importExport.rowLabel', { row: err.row })}:
                  </span>{' '}
                  {t(err.messageKey, err.params)}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setPreview(null)} disabled={importing}>
              {t('common.cancel')}
            </Button>
            <Button
              size="sm"
              onClick={handleConfirm}
              loading={importing}
              disabled={preview.valid.length === 0}
            >
              {preview.valid.length === 0
                ? t('importExport.noValidRows')
                : t('importExport.confirmImport', { count: preview.valid.length })}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
