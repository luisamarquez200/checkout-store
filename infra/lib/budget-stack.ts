import { Stack, type StackProps } from 'aws-cdk-lib';
import { CfnBudget } from 'aws-cdk-lib/aws-budgets';
import type { Construct } from 'constructs';

export interface BudgetStackProps extends StackProps {
  monthlyLimitUsd: number;
  /** Passed at deploy time (`-c budgetEmail=...`), never committed. */
  email: string;
}

/** Emails when the month reaches 80 % of the limit, or is forecast to exceed it. */
export class BudgetStack extends Stack {
  constructor(
    scope: Construct,
    id: string,
    { monthlyLimitUsd, email, ...props }: BudgetStackProps,
  ) {
    super(scope, id, props);

    const notify = (notificationType: 'ACTUAL' | 'FORECASTED', threshold: number) => ({
      notification: {
        notificationType,
        comparisonOperator: 'GREATER_THAN',
        threshold,
        thresholdType: 'PERCENTAGE',
      },
      subscribers: [{ subscriptionType: 'EMAIL', address: email }],
    });

    new CfnBudget(this, 'MonthlyBudget', {
      budget: {
        budgetName: 'checkout-store-monthly',
        budgetType: 'COST',
        timeUnit: 'MONTHLY',
        budgetLimit: { amount: monthlyLimitUsd, unit: 'USD' },
      },
      notificationsWithSubscribers: [notify('ACTUAL', 80), notify('FORECASTED', 100)],
    });
  }
}
