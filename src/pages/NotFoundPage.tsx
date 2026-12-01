import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/constants/routes';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex max-w-md flex-col items-center text-center">
        <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-surface-2 text-content-muted">
          <Compass className="h-7 w-7" />
        </span>
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-1 text-2xl font-semibold text-content">{t('notFound.title')}</h1>
        <p className="mt-2 text-sm text-content-muted">{t('notFound.body')}</p>
        <Link to={ROUTES.dashboard} className="btn-primary mt-6">
          {t('notFound.back')}
        </Link>
      </div>
    </div>
  );
}
