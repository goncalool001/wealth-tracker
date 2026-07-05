import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { TextField, SelectField, TextAreaField, type SelectOption } from '@/components/forms/fields';
import {
  ASSET_TYPES,
  INVESTED_ACCOUNT_TYPES,
  SUPPORTED_CURRENCIES,
  TRANSACTION_SIDES,
  type AssetType,
  type CurrencyCode,
  type TransactionSide,
} from '@/constants/finance';
import { marketDataService } from '@/services/marketData';
import { toast } from '@/store/toastStore';
import { todayIso } from '@/utils/date';
import type { Account } from '@/types/account';
import type { Transaction } from '@/types/transaction';
import type { CreateInput } from '@/types/common';

interface TransactionFormProps {
  initial?: Transaction;
  submitting: boolean;
  /** Investment accounts the holding can be assigned to (sets holdingAccountMap). */
  accounts?: Account[];
  /** Current account mapping for the edited symbol, if any. */
  initialAccountId?: string;
  /** accountId is the chosen investment account, or null for the class default ("Auto"). */
  onSubmit: (data: CreateInput<Transaction>, accountId: string | null) => void;
  onCancel: () => void;
}

interface FormErrors {
  symbol?: string;
  name?: string;
  quantity?: string;
  price?: string;
  date?: string;
}

export function TransactionForm({
  initial,
  submitting,
  accounts,
  initialAccountId,
  onSubmit,
  onCancel,
}: TransactionFormProps) {
  const { t } = useTranslation();
  const [symbol, setSymbol] = useState(initial?.symbol ?? '');
  const [name, setName] = useState(initial?.name ?? '');
  const [assetType, setAssetType] = useState<AssetType>(initial?.assetType ?? 'stock');
  const [side, setSide] = useState<TransactionSide>(initial?.side ?? 'buy');
  const [quantity, setQuantity] = useState(initial ? String(initial.quantity) : '');
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [currency, setCurrency] = useState<CurrencyCode>(initial?.currency ?? 'EUR');
  const [date, setDate] = useState(initial?.date ?? todayIso());
  const [fees, setFees] = useState(initial?.fees != null ? String(initial.fees) : '');
  const [isin, setIsin] = useState(initial?.isin ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [accountId, setAccountId] = useState(initialAccountId ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [lookingUp, setLookingUp] = useState(false);

  const investmentAccounts = (accounts ?? []).filter((a) =>
    INVESTED_ACCOUNT_TYPES.includes(a.type),
  );
  const accountOptions: SelectOption[] = [
    { value: '', label: t('portfolio.account.auto') },
    ...investmentAccounts.map((a) => ({ value: a.id, label: a.name })),
  ];

  // 'cash' is not a tradeable portfolio asset — cash lives in Accounts, not here.
  const typeOptions: SelectOption[] = ASSET_TYPES.filter((value) => value !== 'cash').map(
    (value) => ({ value, label: t(`assetTypes.${value}`) }),
  );
  const sideOptions: SelectOption[] = TRANSACTION_SIDES.map((value) => ({
    value,
    label: t(`portfolio.sides.${value}`),
  }));
  const currencyOptions: SelectOption[] = SUPPORTED_CURRENCIES.map((value) => ({
    value,
    label: value,
  }));

  const handleLookup = async () => {
    if (!symbol.trim()) return;
    setLookingUp(true);
    try {
      const asset = await marketDataService.getAssetData(symbol.trim(), assetType);
      if (asset) {
        setName(asset.name);
        setPrice(String(asset.price));
        if (SUPPORTED_CURRENCIES.includes(asset.currency as CurrencyCode)) {
          setCurrency(asset.currency as CurrencyCode);
        }
      } else {
        toast.error(t('portfolio.lookupFailed'));
      }
    } catch {
      toast.error(t('portfolio.lookupFailed'));
    } finally {
      setLookingUp(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};
    if (!symbol.trim()) next.symbol = t('validation.required');
    if (!name.trim()) next.name = t('validation.required');
    const qty = Number(quantity);
    if (quantity.trim() === '' || Number.isNaN(qty) || qty <= 0) next.quantity = t('validation.positive');
    const unitPrice = Number(price);
    if (price.trim() === '' || Number.isNaN(unitPrice) || unitPrice < 0) next.price = t('validation.nonNegative');
    if (!date) next.date = t('validation.required');
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const parsedFees = Number(fees);
    const trimmedNotes = notes.trim();
    onSubmit(
      {
        symbol: symbol.trim().toUpperCase(),
        name: name.trim(),
        assetType,
        side,
        quantity: qty,
        price: unitPrice,
        currency,
        date,
        ...(fees.trim() !== '' && !Number.isNaN(parsedFees) ? { fees: parsedFees } : {}),
        ...(isin.trim() ? { isin: isin.trim().toUpperCase() } : {}),
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      },
      accountId || null,
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <TextField
            id="tx-symbol"
            label={t('portfolio.fields.symbol')}
            value={symbol}
            onChange={setSymbol}
            placeholder={t('portfolio.symbolPlaceholder')}
            error={errors.symbol}
            required
            autoFocus
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleLookup}
          loading={lookingUp}
          disabled={!symbol.trim()}
          className="mb-[1px]"
        >
          {!lookingUp && <Search className="h-4 w-4" />}
          {t('portfolio.lookup')}
        </Button>
      </div>

      <TextField
        id="tx-name"
        label={t('portfolio.fields.name')}
        value={name}
        onChange={setName}
        error={errors.name}
        required
      />

      <div className="grid grid-cols-2 gap-4">
        <SelectField
          id="tx-type"
          label={t('portfolio.fields.assetType')}
          value={assetType}
          onChange={(v) => setAssetType(v as AssetType)}
          options={typeOptions}
          required
        />
        <SelectField
          id="tx-side"
          label={t('portfolio.fields.side')}
          value={side}
          onChange={(v) => setSide(v as TransactionSide)}
          options={sideOptions}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <TextField
          id="tx-quantity"
          label={t('portfolio.fields.quantity')}
          value={quantity}
          onChange={setQuantity}
          type="number"
          inputMode="decimal"
          step="any"
          error={errors.quantity}
          required
        />
        <TextField
          id="tx-price"
          label={t('portfolio.fields.price')}
          value={price}
          onChange={setPrice}
          type="number"
          inputMode="decimal"
          step="any"
          error={errors.price}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <SelectField
          id="tx-currency"
          label={t('portfolio.fields.currency')}
          value={currency}
          onChange={(v) => setCurrency(v as CurrencyCode)}
          options={currencyOptions}
          required
        />
        <TextField
          id="tx-date"
          label={t('portfolio.fields.date')}
          value={date}
          onChange={setDate}
          type="date"
          error={errors.date}
          required
        />
      </div>

      {investmentAccounts.length > 0 && (
        <SelectField
          id="tx-account"
          label={t('portfolio.fields.account')}
          value={accountId}
          onChange={setAccountId}
          options={accountOptions}
          hint={t('portfolio.fields.accountHint')}
        />
      )}

      <TextField
        id="tx-fees"
        label={t('portfolio.fields.fees')}
        value={fees}
        onChange={setFees}
        type="number"
        inputMode="decimal"
        step="any"
      />

      {assetType === 'etf' && (
        <TextField
          id="tx-isin"
          label={t('portfolio.fields.isin')}
          value={isin}
          onChange={setIsin}
          placeholder="e.g. IE00B3RBWM25"
          hint={t('portfolio.fields.isinHint')}
        />
      )}

      <TextAreaField
        id="tx-notes"
        label={t('portfolio.fields.notes')}
        value={notes}
        onChange={setNotes}
        placeholder={t('accounts.notesPlaceholder')}
      />

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={submitting}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
}
