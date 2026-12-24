/**
 * prediction.js
 * -------------
 * Weighted moving average: with N monthly totals, oldest first, the weights are
 * 1, 2, ..., N, so recent months count for more.
 *
 *   forecast = (1*M1 + 2*M2 + ... + N*MN) / (1 + 2 + ... + N)
 *
 * @param {number[]} monthlyTotals - completed months, oldest first
 * @returns {number|null} rounded forecast, or null with fewer than 2 months
 */
export function weightedMovingAverage(monthlyTotals) {
  if (!Array.isArray(monthlyTotals) || monthlyTotals.length < 2) return null;
  let weightedSum = 0;
  let weightTotal = 0;
  monthlyTotals.forEach((total, i) => {
    weightedSum += (i + 1) * total;
    weightTotal += i + 1;
  });
  return Math.round(weightedSum / weightTotal);
}
