import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import BudgetPage from './BudgetPage';
import { useApp } from '../context/AppContext';
import i18n from '../i18n/config';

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
    useCurrency: vi.fn(() => ({ formatAmount: (val: number) => `$${val}` })),
  };
});

vi.mock('../services/api', () => ({
  currencyApi: {
    getRates: vi.fn(() => Promise.resolve({})),
  },
  getToken: vi.fn(() => 'mock-token'),
}));

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = value.toString(); },
    clear: () => { store = {}; },
    removeItem: (key: string) => { delete store[key]; },
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Mock window.confirm
window.confirm = vi.fn(() => true);

describe('BudgetPage Lifecycle Actions', () => {
  const mockCategories = [
    { id: 'cat-1', name: 'Food', type: 'EXPENSE', color: 'red', icon: 'utensils' },
    { id: 'cat-2', name: 'Rent', type: 'EXPENSE', color: 'blue', icon: 'home' },
  ];

  const mockActiveBudgets = [
    { 
      id: 'bp-1', 
      categoryId: 'cat-1', 
      limit: 100, 
      startDate: '2026-03-01T00:00:00.000Z', 
      endDate: '2026-03-31T23:59:59.999Z', 
      status: 'ACTIVE' 
    },
  ];

  const mockDraftBudgets = [
    { 
      id: 'bp-2', 
      categoryId: 'cat-2', 
      limit: 500, 
      startDate: '2026-04-01T00:00:00.000Z', 
      endDate: '2026-04-30T23:59:59.999Z', 
      status: 'DRAFT' 
    },
  ];

  const mockApp = {
    categories: mockCategories,
    budgetPlans: [...mockActiveBudgets, ...mockDraftBudgets],
    transactions: [],
    addBudgetPlan: vi.fn(),
    updateBudgetPlan: vi.fn(),
    deleteBudgetPlan: vi.fn(),
    wallets: [],
    savingsPlans: [],
    credits: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (window.scrollTo as any)?.mockClear?.();
    i18n.changeLanguage('en');
  });

  it('renders bulk action buttons', () => {
    (useApp as any).mockReturnValue(mockApp);
    render(
      <MemoryRouter>
        <BudgetPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Clone to Draft')).toBeInTheDocument();
    expect(screen.getByText('Finish All')).toBeInTheDocument();
    expect(screen.getByText('Activate Drafts')).toBeInTheDocument();
  });

  it('calls addBudgetPlan when Cloning to Draft', async () => {
    (useApp as any).mockReturnValue(mockApp);
    render(
      <MemoryRouter>
        <BudgetPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Clone to Draft'));

    await waitFor(() => {
      expect(mockApp.addBudgetPlan).toHaveBeenCalledWith(expect.objectContaining({
        categoryId: 'cat-1',
        limit: 100,
        status: 'DRAFT',
      }));
    });
  });

  it('calls updateBudgetPlan when Finishing All', async () => {
    (useApp as any).mockReturnValue(mockApp);
    render(
      <MemoryRouter>
        <BudgetPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Finish All'));

    // Click confirm in AlertDialog
    const confirmBtn = screen.getByText('Confirm');
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockApp.updateBudgetPlan).toHaveBeenCalledWith('bp-1', { status: 'FINISHED' });
    });
  });

  it('calls updateBudgetPlan when Activating Drafts', async () => {
    (useApp as any).mockReturnValue(mockApp);
    render(
      <MemoryRouter>
        <BudgetPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Activate Drafts'));

    await waitFor(() => {
      expect(mockApp.updateBudgetPlan).toHaveBeenCalledWith('bp-2', { status: 'ACTIVE' });
    });
  });

  it('calls deleteBudgetPlan when deleting a draft', async () => {
    (useApp as any).mockReturnValue(mockApp);
    render(
      <MemoryRouter>
        <BudgetPage />
      </MemoryRouter>
    );

    // Find the delete button in the draft section
    // Draft card has "Planned (Drafts)" heading
    const draftCards = screen.getAllByText('Planned (Drafts)')[0].closest('div')?.parentElement?.querySelectorAll('.lucide-trash2');
    const deleteBtn = draftCards?.[draftCards.length - 1]?.parentElement;
    
    if (deleteBtn) {
      fireEvent.click(deleteBtn);
      
      // Click confirm in AlertDialog
      const confirmBtn = screen.getByText('Delete');
      fireEvent.click(confirmBtn);
      
      expect(mockApp.deleteBudgetPlan).toHaveBeenCalledWith('bp-2');
    }
  });

  it('opens budget edit dialog and calls updateBudgetPlan preserving scroll position', async () => {
    (useApp as any).mockReturnValue(mockApp);
    
    // Set scroll position before edit
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(650);
    const scrollToSpy = vi.spyOn(window, 'scrollTo');

    render(
      <MemoryRouter>
        <BudgetPage />
      </MemoryRouter>
    );

    // Find the edit button on the first card
    const editBtns = screen.getAllByLabelText('edit-budget');
    expect(editBtns.length).toBeGreaterThan(0);

    // Set scroll position before clicking edit
    Object.defineProperty(window, 'scrollY', { value: 650, writable: true, configurable: true });

    fireEvent.click(editBtns[0]);

    // Check dialog opens with title
    await waitFor(() => {
      expect(screen.getByText('Edit Budget Plan')).toBeInTheDocument();
    });

    // Update limit input
    const limitInput = document.getElementById('budget-plan-limit') as HTMLInputElement;
    expect(limitInput).toBeTruthy();
    fireEvent.change(limitInput, { target: { value: '250' } });

    // Click submit
    const submitBtn = screen.getByText('Update Budget');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockApp.updateBudgetPlan).toHaveBeenCalledWith('bp-1', expect.objectContaining({
        limit: 250,
      }));
    });

    // Verify scrollTo was called to maintain scroll position
    expect(scrollToSpy).toHaveBeenCalledWith(expect.objectContaining({
      top: 650,
      behavior: 'instant',
    }));
  });

  it('switches between proportional and grid views without throwing', () => {
    (useApp as any).mockReturnValue(mockApp);
    render(
      <MemoryRouter>
        <BudgetPage />
      </MemoryRouter>
    );

    const gridBtn = screen.getByText('Grid View');
    fireEvent.click(gridBtn);
    expect(gridBtn).toBeInTheDocument();

    const propBtn = screen.getByText('Proportional Tiles');
    fireEvent.click(propBtn);
    expect(propBtn).toBeInTheDocument();
  });

  it('calls updateBudgetPeriod when editing period dates', async () => {
    const mockUpdatePeriod = vi.fn().mockResolvedValue({});
    const mockPeriods = [
      {
        id: 'period-1',
        name: 'December 2026',
        startDate: '2026-12-01T00:00:00.000Z',
        endDate: '2026-12-31T00:00:00.000Z',
        status: 'ACTIVE',
      },
    ];

    (useApp as any).mockReturnValue({
      ...mockApp,
      budgetPeriods: mockPeriods,
      budgetPlans: [
        {
          id: 'bp-p1',
          categoryId: 'cat-1',
          periodId: 'period-1',
          limit: 200,
          startDate: '2026-12-01T00:00:00.000Z',
          endDate: '2026-12-31T00:00:00.000Z',
          status: 'ACTIVE',
        },
      ],
      updateBudgetPeriod: mockUpdatePeriod,
    });

    render(
      <MemoryRouter>
        <BudgetPage />
      </MemoryRouter>
    );

    const editButtons = screen.getAllByText('Edit');
    fireEvent.click(editButtons[0]);

    await waitFor(() => {
      expect(document.getElementById('period-dialog-startDate')).toBeInTheDocument();
    });

    const startInput = document.getElementById('period-dialog-startDate') as HTMLInputElement;
    const endInput = document.getElementById('period-dialog-endDate') as HTMLInputElement;
    fireEvent.change(startInput, { target: { value: '2026-12-05' } });
    fireEvent.change(endInput, { target: { value: '2027-01-05' } });

    const updateBtn = screen.getByText('Update Budget');
    fireEvent.click(updateBtn);

    await waitFor(() => {
      expect(mockUpdatePeriod).toHaveBeenCalledWith('period-1', {
        name: 'December 2026',
        startDate: '2026-12-05T00:00:00.000Z',
        endDate: '2027-01-05T00:00:00.000Z',
      });
    });
  });
});
