import type {
  BudgetCategory,
  Expense,
  Guest,
  Savings,
  SavingsTransaction,
  TaskSummaryItem,
  Workspace,
} from '@/types/domain';

/** Synthetic test records only. Never put real wedding data in fixtures. */
let sequence = 0;
const nextId = (prefix: string) => {
  sequence += 1;
  return `${prefix}-${String(sequence)}`;
};

export const makeCategory = (overrides: Partial<BudgetCategory> = {}): BudgetCategory => ({
  id: nextId('category'),
  name: 'Test category',
  estimatedAmount: 0,
  notes: '',
  isDefault: false,
  sortOrder: 0,
  ...overrides,
});

export const makeExpense = (overrides: Partial<Expense> = {}): Expense => ({
  id: nextId('expense'),
  categoryId: 'category-x',
  description: 'Test expense',
  amount: 0,
  amountPaid: 0,
  dueDate: null,
  paymentDate: null,
  paidBy: 'shared',
  paymentMethod: null,
  paymentStatus: 'unpaid',
  notes: '',
  ...overrides,
});

export const makeSavings = (overrides: Partial<Savings> = {}): Savings => ({
  id: nextId('savings'),
  userId: nextId('user'),
  role: 'bride',
  memberName: 'Test Member',
  openingBalance: 0,
  currentAmount: 0,
  monthlyContribution: 0,
  targetAmount: 0,
  notes: '',
  updatedAt: '2026-01-01T00:00:00Z',
  ...overrides,
});

export const makeTransaction = (overrides: Partial<SavingsTransaction> = {}): SavingsTransaction => ({
  id: nextId('transaction'),
  savingsId: 'savings-x',
  amount: 0,
  transactionDate: '2026-01-01',
  note: '',
  ...overrides,
});

export const makeGuest = (overrides: Partial<Guest> = {}): Guest => ({
  id: nextId('guest'),
  fullName: 'Test Guest',
  phone: null,
  email: null,
  category: 'friends',
  side: 'bride',
  companions: 0,
  rsvpStatus: 'pending',
  invitationStatus: 'not_sent',
  dietaryRequirements: '',
  privateNotes: '',
  ...overrides,
});

export const makeTask = (overrides: Partial<TaskSummaryItem> = {}): TaskSummaryItem => ({
  id: nextId('task'),
  title: 'Test task',
  status: 'not_started',
  dueDate: null,
  ...overrides,
});

export const TEST_WORKSPACE: Workspace = {
  wedding: {
    id: 'wedding-test',
    name: 'Test Journal',
    budgetTarget: null,
    brideName: '',
    groomName: '',
    currency: 'MYR',
    timezone: 'Asia/Kuala_Lumpur',
    publicCode: 'test-code',
    isPublished: false,
  },
  members: [
    {
      id: 'm1',
      userId: 'user-bride',
      role: 'bride',
      isOwner: true,
      joinedAt: '2026-01-01T00:00:00Z',
      displayName: 'Test Bride',
    },
  ],
  currentMember: {
    id: 'm1',
    userId: 'user-bride',
    role: 'bride',
    isOwner: true,
    joinedAt: '2026-01-01T00:00:00Z',
    displayName: 'Test Bride',
  },
  partner: null,
};
