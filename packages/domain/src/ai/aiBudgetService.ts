import { AiBudget } from '@trendline/database';
import { getServerEnv } from '@trendline/config';

export interface BudgetStatus {
  periodDaily: string;
  periodMonthly: string;
  dailySpentMicroUsd: number;
  dailyReservedMicroUsd: number;
  dailyLimitMicroUsd: number;
  monthlySpentMicroUsd: number;
  monthlyReservedMicroUsd: number;
  monthlyLimitMicroUsd: number;
  allowPaidRequests: boolean;
  canProceed: boolean;
  message?: string;
}

export class AiBudgetService {
  private getPeriodKeys(): { daily: string; monthly: string } {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    return {
      daily: `${year}-${month}-${day}`,
      monthly: `${year}-${month}`,
    };
  }

  public async getBudgetStatus(): Promise<BudgetStatus> {
    const env = getServerEnv();
    const { daily, monthly } = this.getPeriodKeys();

    const [dailyDoc, monthlyDoc] = await Promise.all([
      AiBudget.findOne({ periodType: 'daily', periodKey: daily }),
      AiBudget.findOne({ periodType: 'monthly', periodKey: monthly }),
    ]);

    const dailySpent = dailyDoc?.spentMicroUsd || 0;
    const dailyReserved = dailyDoc?.reservedMicroUsd || 0;
    const dailyLimit = env.AI_DAILY_BUDGET_USD * 1_000_000;

    const monthlySpent = monthlyDoc?.spentMicroUsd || 0;
    const monthlyReserved = monthlyDoc?.reservedMicroUsd || 0;
    const monthlyLimit = env.AI_MONTHLY_BUDGET_USD * 1_000_000;

    const allowPaid = env.AI_ALLOW_PAID_REQUESTS;

    // If paid requests not allowed and limits are 0, only free operations are permitted
    let canProceed = true;
    let message: string | undefined;

    if (!allowPaid && (dailyLimit === 0 || monthlyLimit === 0)) {
      // In free-only mode, operation is allowed under free quota
      canProceed = true;
      message = 'Operating under Free-Tier Quota Policy. Paid API charges are blocked.';
    } else {
      if (dailyLimit > 0 && dailySpent + dailyReserved >= dailyLimit) {
        canProceed = false;
        message = `Daily budget exhausted ($${(dailySpent / 1_000_000).toFixed(2)} / $${env.AI_DAILY_BUDGET_USD.toFixed(2)})`;
      } else if (monthlyLimit > 0 && monthlySpent + monthlyReserved >= monthlyLimit) {
        canProceed = false;
        message = `Monthly budget exhausted ($${(monthlySpent / 1_000_000).toFixed(2)} / $${env.AI_MONTHLY_BUDGET_USD.toFixed(2)})`;
      }
    }

    return {
      periodDaily: daily,
      periodMonthly: monthly,
      dailySpentMicroUsd: dailySpent,
      dailyReservedMicroUsd: dailyReserved,
      dailyLimitMicroUsd: dailyLimit,
      monthlySpentMicroUsd: monthlySpent,
      monthlyReservedMicroUsd: monthlyReserved,
      monthlyLimitMicroUsd: monthlyLimit,
      allowPaidRequests: allowPaid,
      canProceed,
      message,
    };
  }

  public async reserveBudget(
    jobRunId: string,
    estimatedCostMicroUsd: number,
  ): Promise<{ reservationId: string }> {
    const status = await this.getBudgetStatus();
    if (!status.canProceed) {
      throw new Error(`AI generation budget blocked: ${status.message}`);
    }

    const { daily, monthly } = this.getPeriodKeys();
    const reservationId = `res_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15-minute lease

    // Atomically update daily budget reservation
    await AiBudget.findOneAndUpdate(
      { periodType: 'daily', periodKey: daily },
      {
        $inc: { reservedMicroUsd: estimatedCostMicroUsd },
        $push: {
          reservations: {
            reservationId,
            jobRunId,
            amountMicroUsd: estimatedCostMicroUsd,
            expiresAt,
          },
        },
      },
      { upsert: true, new: true },
    );

    await AiBudget.findOneAndUpdate(
      { periodType: 'monthly', periodKey: monthly },
      {
        $inc: { reservedMicroUsd: estimatedCostMicroUsd },
        $push: {
          reservations: {
            reservationId,
            jobRunId,
            amountMicroUsd: estimatedCostMicroUsd,
            expiresAt,
          },
        },
      },
      { upsert: true, new: true },
    );

    return { reservationId };
  }

  public async commitBudget(
    reservationId: string,
    actualCostMicroUsd: number,
  ): Promise<void> {
    const { daily, monthly } = this.getPeriodKeys();

    for (const { type, key } of [
      { type: 'daily', key: daily },
      { type: 'monthly', key: monthly },
    ]) {
      const budgetDoc = await AiBudget.findOne({ periodType: type, periodKey: key });
      if (!budgetDoc) continue;

      const reservation = budgetDoc.reservations.find(r => r.reservationId === reservationId);
      const reservedAmount = reservation?.amountMicroUsd || 0;

      await AiBudget.updateOne(
        { periodType: type, periodKey: key },
        {
          $inc: {
            spentMicroUsd: actualCostMicroUsd,
            reservedMicroUsd: -reservedAmount,
            articlesGeneratedCount: 1,
          },
          $pull: { reservations: { reservationId } },
        },
      );
    }
  }

  public async releaseBudget(reservationId: string): Promise<void> {
    const { daily, monthly } = this.getPeriodKeys();

    for (const { type, key } of [
      { type: 'daily', key: daily },
      { type: 'monthly', key: monthly },
    ]) {
      const budgetDoc = await AiBudget.findOne({ periodType: type, periodKey: key });
      if (!budgetDoc) continue;

      const reservation = budgetDoc.reservations.find(r => r.reservationId === reservationId);
      const reservedAmount = reservation?.amountMicroUsd || 0;

      await AiBudget.updateOne(
        { periodType: type, periodKey: key },
        {
          $inc: { reservedMicroUsd: -reservedAmount },
          $pull: { reservations: { reservationId } },
        },
      );
    }
  }
}
