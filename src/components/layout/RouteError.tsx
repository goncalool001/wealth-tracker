import { isRouteErrorResponse, useRouteError, useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';

export function RouteError() {
  const error = useRouteError();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : t('common.errorBody');

  return (
    <div className="grid min-h-screen place-items-center bg-bg px-6">
      <div className="flex max-w-md flex-col items-center text-center">
        <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-negative/10 text-negative">
          <AlertTriangle className="h-7 w-7" />
        </span>
        <h1 className="text-xl font-semibold text-content">{t('common.error')}</h1>
        <p className="mt-2 text-sm text-content-muted">{detail}</p>
        <div className="mt-6 flex gap-3">
          <Button variant="outline" onClick={() => navigate(0)}>
            {t('common.retry')}
          </Button>
          <Button onClick={() => navigate('/')}>{t('notFound.back')}</Button>
        </div>
      </div>
    </div>
  );
}
