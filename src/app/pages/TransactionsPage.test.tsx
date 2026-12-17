import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import TransactionsPage from './TransactionsPage';
import { useApp } from '../context/AppContext';
import i18n from '../i18n/config';

// Radix Select needs browser APIs jsdom lacks; render native selects so state
// transitions (category change, Link default) can be asserted deterministically.
vi.mock('../components/ui/select', async () => {
  const React = await import('react');

  const SelectTrigger = () => null;
  const SelectContent = () => null;
  const SelectValue = () => null;
  const SelectItem = () => null;

  const Select = ({ value, onValueChange, children }: any) => {
    const parts = React.Children.toArray(children) as any[];
    const trigger = parts.find((part) => part.type === SelectTrigger);
    const content = parts.find((part) => part.type === SelectContent);
    const options = React.Children.toArray(content?.props?.children ?? []) as any[];

    return React.createElement(
      'select',
      {
        id: trigger?.props?.id,
        value,
        onChange: (event: any) => onValueChange(event.target.value),
      },
      options.map((option, index) => {
        if (option.type === SelectItem) {
          return React.createElement('option', { key: index, value: option.props.value }, option.props.children);
        }
        if (option.type === SelectValue) {
          return React.createElement('option', { key: index, value: '' }, option.props.placeholder);
        }
        return React.createElement('option', { key: index, value: '' }, option);
      })
    );
  };

  return { Select, SelectTrigger, SelectContent, SelectItem, SelectValue };
});

// Mock dependencies
vi.mock('../context/AppContext', () => {
  const mockHook = vi.fn();
  return {
    useApp: mockHook,
    useAuth: mockHook,
    useWallets: mockHook,
    useCategories: mockHook,
    useTransactions: mockHook,
    useBudgets: mockHook,
    useSavings: mockHook,
    useCredits: mockHook,
    useSubscriptions: mockHook,
    usePlannedExpenses: mockHook,
  };
});

describe('TransactionsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    i18n.changeLanguage('en');
  });
  const mockWallets = [
    { id: 'wallet-1', name: 'Cash', currency: 'USD', balance: 100 },
    { id: 'wallet-2', name: 'Bank', currency: 'USD', balance: 500 },
  ];

  const mockCategories = [
    { id: 'cat-1', name: 'Food', type: 'EXPENSE', color: 'red', icon: 'utensils' },
  ];

  const mockTransactions = [
    { 
      id: 't1', 
      walletId: 'wallet-1', 
      categoryId: 'cat-1', 
      type: 'EXPENSE', 
      amount: 10, 
      description: 'Lunch', 
      date: new Date().toISOString(),
      createdAt: new Date().toISOString()
    },
    { 
      id: 't2', 
      walletId: 'wallet-2', 
      categoryId: 'cat-1', 
      type: 'EXPENSE', 
      amount: 20, 
      description: 'Dinner', 
      date: new Date().toISOString(),
      createdAt: new Date().toISOString()
    },
  ];

  it('filters transactions by walletId from query parameters', () => {
    (useApp as any).mockReturnValue({
      wallets: mockWallets,
      categories: mockCategories,
      transactions: mockTransactions,
      addTransaction: vi.fn(),
      deleteTransaction: vi.fn(),
      plannedExpenses: [],
    });

    render(
      <MemoryRouter initialEntries={['/transactions?walletId=wallet-1']}>
        <TransactionsPage />
      </MemoryRouter>
    );

    // Should see Lunch but not Dinner
    expect(screen.getByText('Lunch')).toBeInTheDocument();
    expect(screen.queryByText('Dinner')).not.toBeInTheDocument();

    // Select should show 'Cash' (Wallet is the first dropdown)
    const selects = screen.getAllByRole('combobox');
    expect(selects[0]).toHaveTextContent('Cash');
  });

  it('shows all transactions when no walletId is provided', () => {
    (useApp as any).mockReturnValue({
      wallets: mockWallets,
      categories: mockCategories,
      transactions: mockTransactions,
      addTransaction: vi.fn(),
      deleteTransaction: vi.fn(),
      plannedExpenses: [],
    });

    render(
      <MemoryRouter initialEntries={['/transactions']}>
        <TransactionsPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Lunch')).toBeInTheDocument();
    expect(screen.getByText('Dinner')).toBeInTheDocument();
  });

  it('sorts transactions by date DESC and createdAt DESC', () => {
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    const transactions = [
      { 
        id: 't-old-day', 
        date: yesterday.toISOString(), 
        createdAt: now.toISOString(),
        description: 'Old Day',
        walletId: 'wallet-1', categoryId: 'cat-1', type: 'EXPENSE', amount: 10
      },
      { 
        id: 't-new-day-first', 
        date: now.toISOString(), 
        createdAt: new Date(now.getTime() - 1000).toISOString(),
        description: 'New Day First Added',
        walletId: 'wallet-1', categoryId: 'cat-1', type: 'EXPENSE', amount: 10
      },
      { 
        id: 't-new-day-second', 
        date: now.toISOString(), 
        createdAt: now.toISOString(),
        description: 'New Day Second Added',
        walletId: 'wallet-1', categoryId: 'cat-1', type: 'EXPENSE', amount: 10
      },
    ];

    (useApp as any).mockReturnValue({
      wallets: mockWallets,
      categories: mockCategories,
      transactions: transactions,
      addTransaction: vi.fn(),
      deleteTransaction: vi.fn(),
      plannedExpenses: [],
    });

    render(
      <MemoryRouter initialEntries={['/transactions']}>
        <TransactionsPage />
      </MemoryRouter>
    );

    const items = screen.getAllByText(/Day/);
    // Order should be: New Day Second Added (same date, later createdAt), New Day First Added, Old Day
    expect(items[0]).toHaveTextContent('New Day Second Added');
    expect(items[1]).toHaveTextContent('New Day First Added');
    expect(items[2]).toHaveTextContent('Old Day');
  });

  it('keeps Link on None and does not prefill from planned expenses when opening Add Transaction', async () => {
    const mockPlannedExpenses = [
      {
        id: 'pe-food',
        name: 'Weekly Groceries',
        expectedAmount: 150,
        currency: 'USD',
        categoryId: 'cat-1',
        frequency: 'WEEKLY',
      },
    ];

    const mockAddTransaction = vi.fn().mockResolvedValue({});

    (useApp as any).mockReturnValue({
      wallets: mockWallets,
      categories: mockCategories,
      transactions: mockTransactions,
      addTransaction: mockAddTransaction,
      deleteTransaction: vi.fn(),
      plannedExpenses: mockPlannedExpenses,
      budgetPeriods: [],
    });

    render(
      <MemoryRouter initialEntries={['/transactions']}>
        <TransactionsPage />
      </MemoryRouter>
    );

    // Click Add Transaction button
    const addBtn = screen.getByText('Add Transaction');
    fireEvent.click(addBtn);

    // The dialog should open
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Even with a matching planned expense, Link must stay on None by default
    const plannedExpenseSelect = document.getElementById('planned-expense') as HTMLSelectElement;
    expect(plannedExpenseSelect).toBeInTheDocument();
    expect(plannedExpenseSelect.value).toBe('none');

    // No auto-filled description or amount either
    const descInput = screen.getByLabelText(/Description/i) as HTMLInputElement;
    expect(descInput.value).toBe('');

    const amountInput = screen.getByLabelText(/^Amount/i) as HTMLInputElement;
    expect(amountInput.value).toBe('');
  });

  it('does not link a planned expense or overwrite fields when the category changes', async () => {
    const categories = [
      ...mockCategories,
      { id: 'cat-2', name: 'Transport', type: 'EXPENSE', color: 'blue', icon: 'car' },
    ];
    (useApp as any).mockReturnValue({
      wallets: mockWallets,
      categories,
      transactions: mockTransactions,
      addTransaction: vi.fn().mockResolvedValue({}),
      deleteTransaction: vi.fn(),
      plannedExpenses: [{
        id: 'pe-transport',
        name: 'Monthly Pass',
        expectedAmount: 150,
        currency: 'USD',
        categoryId: 'cat-2',
        frequency: 'MONTHLY',
      }],
    });

    render(
      <MemoryRouter initialEntries={['/transactions']}>
        <TransactionsPage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByText('Add Transaction'));

    const descInput = screen.getByLabelText(/Description/i) as HTMLInputElement;
    const amountInput = screen.getByLabelText(/^Amount/i) as HTMLInputElement;
    fireEvent.change(descInput, { target: { value: 'Custom work' } });
    fireEvent.change(amountInput, { target: { value: '12.34' } });

    fireEvent.change(document.getElementById('tx-add-category')!, { target: { value: 'cat-2' } });

    const plannedExpenseSelect = document.getElementById('planned-expense') as HTMLSelectElement;
    expect(plannedExpenseSelect.value).toBe('none');
    expect(descInput.value).toBe('Custom work');
    expect(amountInput.value).toBe('12.34');
  });

  it('displays transaction currency matching the wallet currency (USD, UAH, EUR, and cross-currency transfers)', () => {
    const wallets = [
      { id: 'w-usd', name: 'USD Card', currency: 'USD', balance: 100 },
      { id: 'w-uah', name: 'UAH Card', currency: 'UAH', balance: 4000 },
      { id: 'w-eur', name: 'EUR Card', currency: 'EUR', balance: 200 },
    ];

    const txs = [
      {
        id: 'tx-eur',
        walletId: 'w-eur',
        categoryId: 'cat-1',
        type: 'EXPENSE',
        amount: 25.5,
        description: 'Coffee in Europe',
        date: '2026-12-01T10:00:00.000Z',
        createdAt: '2026-12-01T10:00:00.000Z',
      },
      {
        id: 'tx-uah',
        walletId: 'w-uah',
        categoryId: 'cat-1',
        type: 'INCOME',
        amount: 1000,
        description: 'UAH Refund',
        date: '2026-12-02T10:00:00.000Z',
        createdAt: '2026-12-02T10:00:00.000Z',
      },
      {
        id: 'tx-transfer',
        walletId: 'w-eur',
        targetWalletId: 'w-usd',
        categoryId: 'cat-1',
        type: 'TRANSFER',
        amount: 100,
        targetAmount: 108,
        description: 'EUR to USD Transfer',
        date: '2026-12-03T10:00:00.000Z',
        createdAt: '2026-12-03T10:00:00.000Z',
      },
    ];

    (useApp as any).mockReturnValue({
      wallets,
      categories: mockCategories,
      transactions: txs,
      addTransaction: vi.fn(),
      deleteTransaction: vi.fn(),
      plannedExpenses: [],
    });

    render(
      <MemoryRouter initialEntries={['/transactions']}>
        <TransactionsPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/-€25,50/)).toBeInTheDocument();
    expect(screen.getByText(/\+₴1[\s\u00a0]000,00/)).toBeInTheDocument();
    expect(screen.getByText(/€100,00/)).toBeInTheDocument();
    expect(screen.getByText(/\$108,00/)).toBeInTheDocument();
  });
});
