import ItineraryItem from '../models/ItineraryItem.js';

export const BUDGET_CATEGORIES = [
  'accommodation',
  'spa',
  'activity',
  'restaurant',
  'transportation',
  'other',
];

export const getBudgetSummary = async (trip) => {
  const rows = await ItineraryItem.aggregate([
    { $match: { trip: trip._id, status: { $ne: 'cancelled' } } },
    {
      $group: {
        _id: '$expenseCategory',
        total: { $sum: '$estimatedCost' },
        count: { $sum: 1 },
      },
    },
  ]);

  const byCategory = BUDGET_CATEGORIES.reduce((acc, category) => {
    const row = rows.find((r) => r._id === category);
    acc[category] = { total: row?.total || 0, count: row?.count || 0 };
    return acc;
  }, {});

  const spent = Object.values(byCategory).reduce((sum, row) => sum + row.total, 0);
  const remaining = (trip.totalBudget || 0) - spent;
  return {
    currency: trip.currency || 'PKR',
    totalBudget: trip.totalBudget || 0,
    spent,
    remaining,
    percentUsed: trip.totalBudget ? Math.round((spent / trip.totalBudget) * 100) : 0,
    byCategory,
    overBudget: remaining < 0,
  };
};
