import { describe, it, expect } from 'vitest';
import { usdToMicroUsd, microUsdToUsd, formatUsd } from '@trendline/domain';

describe('Currency & Micro-USD Utilities', () => {
  it('should accurately convert USD to micro-USD without rounding drift', () => {
    expect(usdToMicroUsd(1.0)).toBe(1_000_000);
    expect(usdToMicroUsd(0.005)).toBe(5_000);
    expect(usdToMicroUsd(10.5)).toBe(10_500_000);
    expect(usdToMicroUsd(0.000001)).toBe(1);
  });

  it('should accurately convert micro-USD back to USD', () => {
    expect(microUsdToUsd(1_000_000)).toBe(1.0);
    expect(microUsdToUsd(5_000)).toBe(0.005);
    expect(microUsdToUsd(1)).toBe(0.000001);
  });

  it('should format USD accurately', () => {
    const formatted = formatUsd(12.5);
    expect(formatted).toContain('$12.50');
  });
});
