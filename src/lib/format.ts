export function formatInr(amount: number, decimals = 2): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return amount < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatPrice(price: number): string {
  return `₹${price.toFixed(1)}`;
}

export function formatCompactCount(count: number): string {
  if (count >= 100000) {
    return `${(count / 100000).toFixed(1)}L`;
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k`;
  }
  return count.toString();
}
