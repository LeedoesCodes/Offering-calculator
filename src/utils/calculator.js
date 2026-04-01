export function computeAllocation(offering) {
  if (!offering || isNaN(offering) || offering < 0) {
    return null;
  }

  // 1. Tithe Layer
  const tithe = offering * 0.10;
  const remaining = offering - tithe;

  // 2. Primary Allocation (Partition of remaining)
  const fortyBranch = remaining * 0.40;
  const sixtyBranch = remaining * 0.60;

  // 3. Secondary Allocation
  // From 40% branch (Operations)
  const bills = fortyBranch * 0.80;
  const churchFunds = fortyBranch * 0.20;

  // From 60% branch (Staff & Services)
  const pastor = sixtyBranch * 0.30;
  const leftover = sixtyBranch * 0.70;

  const workers = leftover * 0.60;
  const expenses = leftover * 0.40;

  return {
    tithe,
    bills,
    churchFunds,
    pastor,
    workers,
    expenses,
    
    // Intermediates for UI structural representation
    intermediates: {
      remaining,
      fortyBranch,
      sixtyBranch,
      leftover
    }
  };
}
