import { CfnOutput, Duration, Stack, type StackProps } from 'aws-cdk-lib';
import {
  OpenIdConnectProvider,
  PolicyStatement,
  Role,
  WebIdentityPrincipal,
} from 'aws-cdk-lib/aws-iam';
import type { Construct } from 'constructs';
import { TABLE_PREFIX } from './settings';

export interface GithubOidcStackProps extends StackProps {
  /**
   * Repository part of the OIDC `sub` claim allowed to deploy. With GitHub's immutable subjects
   * it carries the numeric ids, `owner@ownerId/repo@repoId`, so a renamed or re-created
   * repository with the same name cannot assume the role.
   */
  repository: string;
  branch: string;
}

const GITHUB_OIDC_HOST = 'token.actions.githubusercontent.com';
/** Default qualifier of `cdk bootstrap`. */
const BOOTSTRAP_QUALIFIER = 'hnb659fds';

/**
 * Lets GitHub Actions deploy without stored access keys: only workflows of `repository` on
 * `branch` can assume the role, and the role can only assume the CDK bootstrap roles and
 * create missing products.
 */
export class GithubOidcStack extends Stack {
  constructor(
    scope: Construct,
    id: string,
    { repository, branch, ...props }: GithubOidcStackProps,
  ) {
    super(scope, id, props);

    const provider = new OpenIdConnectProvider(this, 'GithubProvider', {
      url: `https://${GITHUB_OIDC_HOST}`,
      clientIds: ['sts.amazonaws.com'],
    });

    const role = new Role(this, 'DeployRole', {
      roleName: 'checkout-store-github-deploy',
      maxSessionDuration: Duration.hours(1),
      assumedBy: new WebIdentityPrincipal(provider.openIdConnectProviderArn, {
        StringEquals: {
          [`${GITHUB_OIDC_HOST}:aud`]: 'sts.amazonaws.com',
          [`${GITHUB_OIDC_HOST}:sub`]: `repo:${repository}:ref:refs/heads/${branch}`,
        },
      }),
    });

    role.addToPolicy(
      new PolicyStatement({
        actions: ['sts:AssumeRole'],
        resources: [
          `arn:aws:iam::${this.account}:role/cdk-${BOOTSTRAP_QUALIFIER}-*-${this.account}-${this.region}`,
        ],
      }),
    );
    role.addToPolicy(
      new PolicyStatement({
        actions: ['dynamodb:PutItem'],
        resources: [
          this.formatArn({
            service: 'dynamodb',
            resource: 'table',
            resourceName: `${TABLE_PREFIX}-products`,
          }),
        ],
      }),
    );

    new CfnOutput(this, 'DeployRoleArn', { value: role.roleArn });
  }
}
