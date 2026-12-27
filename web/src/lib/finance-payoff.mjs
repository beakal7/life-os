/** Fixed monthly amortization estimate, monthly compounding, no fees, <= 600 months. */
export function estimatePayoff(balance, annualRate, payment) {
  if (![balance, annualRate, payment].every(Number.isFinite) || balance <= 0 || annualRate < 0 || payment <= 0) return null;
  const monthlyRate = annualRate / 1200;
  if (payment <= balance * monthlyRate) return null;
  let remaining = balance, interest = 0;
  for (let months = 1; months <= 600; months++) {
    const charge = remaining * monthlyRate;
    interest += charge;
    remaining += charge;
    remaining -= Math.min(payment, remaining);
    if (remaining < 0.000001) return { months, interest };
  }
  return null;
}
