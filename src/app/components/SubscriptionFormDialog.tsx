import { useState, useEffect, useMemo, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { formatAmount } from './ui/utils';
import type { Category, Subscription, Wallet } from '../context/AppContext';

export interface SubscriptionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingSub: Subscription | null;
  categories: Category[];
  wallets: Wallet[];
  onSubmit: (payload: Omit<Subscription, 'id' | 'status'> & { nextPaymentDate?: string }, editingSubId?: string) => Promise<void>;
  onCloseAutoFocus?: () => void;
}

export function SubscriptionFormDialog({
  open,
  onOpenChange,
  editingSub,
  categories,
  wallets,
  onSubmit,
  onCloseAutoFocus,
}: SubscriptionFormDialogProps) {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    currency: 'USD',
    frequency: 'MONTHLY',
    startDate: new Date().toISOString().split('T')[0],
    nextPaymentDate: new Date().toISOString().split('T')[0],
    categoryId: '',
    walletId: '',
    note: '',
  });

  const expenseCategories = useMemo(
    () => categories.filter(c => c.type === 'EXPENSE'),
    [categories]
  );

  const defaultWalletIdRef = useRef(wallets[0]?.id || '');
  defaultWalletIdRef.current = wallets[0]?.id || '';

  useEffect(() => {
    if (!open) return;

    if (editingSub) {
      setFormData({
        name: editingSub.name,
        amount: editingSub.amount.toString(),
        currency: editingSub.currency,
        frequency: editingSub.frequency,
        startDate: editingSub.startDate.split('T')[0],
        nextPaymentDate: editingSub.nextPaymentDate ? editingSub.nextPaymentDate.split('T')[0] : '',
        categoryId: editingSub.categoryId || '',
        walletId: editingSub.walletId,
        note: editingSub.note || '',
      });
    } else {
      const today = new Date().toISOString().split('T')[0];
      setFormData({
        name: '',
        amount: '',
        currency: 'USD',
        frequency: 'MONTHLY',
        startDate: today,
        nextPaymentDate: today,
        categoryId: '',
        walletId: defaultWalletIdRef.current,
        note: '',
      });
    }
  }, [open, editingSub]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.walletId) {
      toast.error(t('wallet.selectWallet', 'Please select a wallet'));
      return;
    }

    setIsLoading(true);
    try {
      const payload: any = {
        name: formData.name,
        amount: parseFloat(formData.amount),
        currency: formData.currency,
        frequency: formData.frequency as Subscription['frequency'],
        startDate: new Date(formData.startDate).toISOString(),
        categoryId: formData.categoryId || undefined,
        walletId: formData.walletId,
        note: formData.note || undefined,
      };

      if (editingSub && formData.nextPaymentDate) {
        payload.nextPaymentDate = new Date(formData.nextPaymentDate).toISOString();
      }

      await onSubmit(payload, editingSub?.id);
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || t('subscriptions.failSave'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[500px] rounded-[2rem] border-none shadow-2xl"
        onCloseAutoFocus={(e) => {
          if (onCloseAutoFocus) {
            e.preventDefault();
            onCloseAutoFocus();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-2xl font-black text-slate-900">
            {editingSub ? t('subscriptions.editSubscription') : t('subscriptions.createSubscription')}
          </DialogTitle>
          <DialogDescription className="font-medium text-slate-500">
            {t('subscriptions.addDescription', 'Enter the details for your recurring subscription service.')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 pt-6">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-bold text-slate-700 ml-1">
              {t('subscriptions.name')}
            </Label>
            <Input
              id="name"
              placeholder={t('subscriptions.namePlaceholder')}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="h-12 rounded-xl bg-slate-50 border-slate-200 focus:ring-indigo-500 transition-all font-medium"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount" className="text-sm font-bold text-slate-700 ml-1">
                {t('subscriptions.amount')}
              </Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency" className="text-sm font-bold text-slate-700 ml-1">
                {t('wallet.currency', 'Currency')}
              </Label>
              <Select value={formData.currency} onValueChange={(v) => setFormData({ ...formData, currency: v })}>
                <SelectTrigger id="currency" className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                  <SelectItem value="USD">USD ($)</SelectItem>
                  <SelectItem value="UAH">UAH (₴)</SelectItem>
                  <SelectItem value="EUR">EUR (€)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="frequency" className="text-sm font-bold text-slate-700 ml-1">
                {t('subscriptions.frequency')}
              </Label>
              <Select value={formData.frequency} onValueChange={(v) => setFormData({ ...formData, frequency: v })}>
                <SelectTrigger id="frequency" className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                  <SelectItem value="DAILY">{t('subscriptions.daily')}</SelectItem>
                  <SelectItem value="WEEKLY">{t('subscriptions.weekly')}</SelectItem>
                  <SelectItem value="MONTHLY">{t('subscriptions.monthly')}</SelectItem>
                  <SelectItem value="YEARLY">{t('subscriptions.yearly')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="startDate" className="text-sm font-bold text-slate-700 ml-1">
                {t('subscriptions.startDate')}
              </Label>
              <Input
                id="startDate"
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium"
                required
              />
            </div>
          </div>

          {editingSub && editingSub.status === 'ACTIVE' && (
            <div className="space-y-2 p-4 rounded-xl bg-indigo-50 border border-indigo-100">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="nextPaymentDate" className="text-sm font-bold text-indigo-700 ml-1">
                  {t('subscriptions.nextPaymentDate', 'Next Payment Date')}
                </Label>
                <span className="text-xs text-indigo-500 font-medium">
                  {t('subscriptions.manualOverride', 'Manual override')}
                </span>
              </div>
              <Input
                id="nextPaymentDate"
                type="date"
                value={formData.nextPaymentDate || ''}
                onChange={(e) => setFormData({ ...formData, nextPaymentDate: e.target.value })}
                className="h-12 rounded-xl bg-white border-indigo-200 font-medium focus:ring-indigo-500"
              />
              <p className="text-xs text-indigo-500 ml-1">
                {t('subscriptions.nextPaymentHint', 'Override the automatically calculated next due date.')}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="categoryId" className="text-sm font-bold text-slate-700 ml-1">
                {t('transactions.category', 'Category')}
              </Label>
              <Select
                value={formData.categoryId}
                onValueChange={(val) => setFormData({ ...formData, categoryId: val })}
              >
                <SelectTrigger id="categoryId" className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium">
                  <SelectValue placeholder={t('transactions.selectCategory', 'Select category')} />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                  {expenseCategories.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
                        {c.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="walletId" className="text-sm font-bold text-slate-700 ml-1">
                {t('transactions.wallet', 'Wallet')}
              </Label>
              <Select
                value={formData.walletId}
                onValueChange={(val) => setFormData({ ...formData, walletId: val })}
                required
              >
                <SelectTrigger id="walletId" className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium">
                  <SelectValue placeholder={t('transactions.selectWallet', 'Select wallet')} />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                  {wallets.map(w => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.name} ({formatAmount(w.balance)} {w.currency})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="note" className="text-sm font-bold text-slate-700 ml-1">
              {t('budget.note', 'Note')}
            </Label>
            <Input
              id="note"
              placeholder={t('budget.notePlaceholder', 'Optional note')}
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              className="h-12 rounded-xl bg-slate-50 border-slate-200 font-medium"
            />
          </div>

          <Button
            type="submit"
            className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 shadow-lg text-lg font-black tracking-tight"
            disabled={isLoading}
          >
            {isLoading
              ? t('common.saving', 'Saving...')
              : editingSub
                ? t('common.saveChanges', 'Save Changes')
                : t('subscriptions.createSubscription')}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
