import { App, Tags } from 'aws-cdk-lib';
import { AppStack } from './app-stack';
import { BudgetStack } from './budget-stack';
import { DataStack } from './data-stack';
import { PROJECT } from './settings';

const DEFAULT_BUDGET_USD = 5;

const app = new App();
const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-1' };

const data = new DataStack(app, 'CheckoutStore-Data', { env });
new AppStack(app, 'CheckoutStore-App', { env, tables: data.tables });

const budgetEmail: unknown = app.node.tryGetContext('budgetEmail');
if (typeof budgetEmail === 'string' && budgetEmail.includes('@')) {
  new BudgetStack(app, 'CheckoutStore-Budget', {
    env,
    email: budgetEmail,
    monthlyLimitUsd: Number(app.node.tryGetContext('budgetUsd') ?? DEFAULT_BUDGET_USD),
  });
}

Tags.of(app).add('project', PROJECT);
app.synth();
