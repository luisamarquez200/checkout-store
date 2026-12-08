import { CfnOutput, Duration, Fn, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import { CfnStage, HttpApi } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import {
  AllowedMethods,
  CachePolicy,
  Distribution,
  HeadersFrameOption,
  HeadersReferrerPolicy,
  HttpVersion,
  OriginProtocolPolicy,
  OriginRequestPolicy,
  PriceClass,
  ResponseHeadersPolicy,
  ViewerProtocolPolicy,
  type ResponseSecurityHeadersBehavior,
} from 'aws-cdk-lib/aws-cloudfront';
import { HttpOrigin, S3BucketOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import { Effect, PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Architecture, Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction, OutputFormat } from 'aws-cdk-lib/aws-lambda-nodejs';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { BlockPublicAccess, Bucket, BucketEncryption } from 'aws-cdk-lib/aws-s3';
import { BucketDeployment, CacheControl, Source } from 'aws-cdk-lib/aws-s3-deployment';
import type { Construct } from 'constructs';
import type { DataTables } from './data-stack';
import {
  API_BUNDLE_ENTRY,
  FEES_IN_CENTS,
  REPO_ROOT,
  SECRETS_PATH,
  TABLE_PREFIX,
  WEB_DIST,
} from './settings';

export interface AppStackProps extends StackProps {
  tables: DataTables;
  paymentGatewayBaseUrl: URL;
}

/** The browser only talks to its own origin and, to tokenize the card, to the gateway. */
export const contentSecurityPolicy = (paymentGatewayOrigin: string): string =>
  [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' ${paymentGatewayOrigin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');

/** Vite writes content-hashed bundles here, so they never change under the same name. */
const HASHED_ASSETS_DIR = 'assets';
/** Product photos keep their name when replaced, so they are cached for a day, not a year. */
const IMAGES_DIR = 'images';
const IMAGES_MAX_AGE = Duration.days(1);

/** Nest's optional integrations it loads lazily; they are not installed, so not bundled. */
const NEST_OPTIONAL_MODULES = [
  '@nestjs/microservices',
  '@nestjs/microservices/microservices-module',
  '@nestjs/websockets',
  '@nestjs/websockets/socket-module',
  '@nestjs/platform-fastify',
  '@fastify/static',
  'class-transformer/storage',
];

/** API (Lambda + HTTP API) and web (S3 + CloudFront) behind one CloudFront domain. */
export class AppStack extends Stack {
  private readonly paymentGatewayBaseUrl: URL;

  constructor(
    scope: Construct,
    id: string,
    { tables, paymentGatewayBaseUrl, ...props }: AppStackProps,
  ) {
    super(scope, id, props);
    this.paymentGatewayBaseUrl = paymentGatewayBaseUrl;

    const api = this.createApi(tables);
    const distribution = this.createDistribution(api);

    new CfnOutput(this, 'Url', { value: `https://${distribution.distributionDomainName}` });
    new CfnOutput(this, 'DistributionId', { value: distribution.distributionId });
  }

  private createApi(tables: DataTables): HttpApi {
    const handler = new NodejsFunction(this, 'ApiFunction', {
      entry: API_BUNDLE_ENTRY,
      handler: 'handler',
      runtime: Runtime.NODEJS_24_X,
      architecture: Architecture.ARM_64,
      memorySize: 1024,
      timeout: Duration.seconds(25),
      projectRoot: REPO_ROOT,
      depsLockFilePath: `${REPO_ROOT}/package-lock.json`,
      logGroup: new LogGroup(this, 'ApiLogs', {
        retention: RetentionDays.TWO_WEEKS,
        removalPolicy: RemovalPolicy.DESTROY,
      }),
      environment: {
        NODE_OPTIONS: '--enable-source-maps',
        LOG_LEVEL: 'info',
        BASE_FEE_IN_CENTS: String(FEES_IN_CENTS.base),
        DELIVERY_FEE_IN_CENTS: String(FEES_IN_CENTS.delivery),
        DYNAMODB_TABLE_PREFIX: TABLE_PREFIX,
        PAYMENT_GATEWAY_BASE_URL: this.paymentGatewayBaseUrl.href,
        PAYMENT_GATEWAY_TIMEOUT_MS: '8000',
        PAYMENT_GATEWAY_SECRETS_PATH: SECRETS_PATH,
      },
      bundling: {
        format: OutputFormat.CJS,
        minify: true,
        sourceMap: true,
        externalModules: ['@aws-sdk/*', ...NEST_OPTIONAL_MODULES],
        // Swagger UI serves its static files from this package at runtime.
        nodeModules: ['swagger-ui-dist'],
      },
    });

    const { products, customers, transactions, deliveries } = tables;
    for (const table of [products, customers, transactions, deliveries]) {
      table.grantReadWriteData(handler);
    }
    handler.addToRolePolicy(
      new PolicyStatement({
        actions: ['ssm:GetParametersByPath'],
        resources: [
          this.formatArn({
            service: 'ssm',
            resource: 'parameter',
            resourceName: SECRETS_PATH.slice(1),
          }),
        ],
      }),
    );
    handler.addToRolePolicy(
      new PolicyStatement({
        effect: Effect.ALLOW,
        actions: ['kms:Decrypt'],
        resources: ['*'],
        // Only the AWS managed key used through SSM to decrypt the SecureString parameters.
        conditions: { StringEquals: { 'kms:ViaService': `ssm.${this.region}.amazonaws.com` } },
      }),
    );

    const api = new HttpApi(this, 'HttpApi', {
      defaultIntegration: new HttpLambdaIntegration('ApiIntegration', handler),
    });
    const stage = api.defaultStage?.node.defaultChild;
    if (stage instanceof CfnStage) {
      stage.defaultRouteSettings = { throttlingRateLimit: 20, throttlingBurstLimit: 40 };
    }
    return api;
  }

  private createDistribution(api: HttpApi): Distribution {
    const bucket = new Bucket(this, 'WebBucket', {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const securityHeaders: ResponseSecurityHeadersBehavior = {
      strictTransportSecurity: {
        accessControlMaxAge: Duration.days(730),
        includeSubdomains: true,
        preload: true,
        override: true,
      },
      frameOptions: { frameOption: HeadersFrameOption.DENY, override: true },
      contentTypeOptions: { override: true },
      referrerPolicy: {
        referrerPolicy: HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
        override: true,
      },
    };
    const permissionsPolicy = {
      header: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=()',
      override: true,
    };
    const webHeaders = new ResponseHeadersPolicy(this, 'WebHeaders', {
      securityHeadersBehavior: {
        ...securityHeaders,
        contentSecurityPolicy: {
          contentSecurityPolicy: contentSecurityPolicy(this.paymentGatewayBaseUrl.origin),
          override: true,
        },
      },
      customHeadersBehavior: {
        customHeaders: [
          permissionsPolicy,
          { header: 'Cross-Origin-Opener-Policy', value: 'same-origin', override: true },
          { header: 'Cross-Origin-Resource-Policy', value: 'same-origin', override: true },
        ],
      },
    });
    // The API sets its own CSP with Helmet (Swagger UI needs a different one).
    const apiHeaders = new ResponseHeadersPolicy(this, 'ApiHeaders', {
      securityHeadersBehavior: securityHeaders,
    });

    const apiDomain = Fn.select(2, Fn.split('/', api.apiEndpoint));
    const distribution = new Distribution(this, 'Distribution', {
      comment: 'checkout-store web and API',
      defaultRootObject: 'index.html',
      httpVersion: HttpVersion.HTTP2_AND_3,
      priceClass: PriceClass.PRICE_CLASS_100,
      defaultBehavior: {
        origin: S3BucketOrigin.withOriginAccessControl(bucket),
        viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: webHeaders,
        compress: true,
      },
      additionalBehaviors: {
        // Never cached: polling must always see the current transaction status.
        '/api/*': {
          origin: new HttpOrigin(apiDomain, { protocolPolicy: OriginProtocolPolicy.HTTPS_ONLY }),
          viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: AllowedMethods.ALLOW_ALL,
          cachePolicy: CachePolicy.CACHING_DISABLED,
          originRequestPolicy: OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
          responseHeadersPolicy: apiHeaders,
        },
      },
    });

    this.deployWeb(bucket, distribution);
    return distribution;
  }

  /**
   * Hashed bundles are cached for a year and product photos for a day (CloudFront and browsers
   * follow the object's Cache-Control); everything else is revalidated on every visit.
   */
  private deployWeb(bucket: Bucket, distribution: Distribution): void {
    const source = Source.asset(WEB_DIST);
    const assets = new BucketDeployment(this, 'WebAssetsDeployment', {
      sources: [source],
      destinationBucket: bucket,
      exclude: ['*'],
      include: [`${HASHED_ASSETS_DIR}/*`],
      cacheControl: [
        CacheControl.setPublic(),
        CacheControl.maxAge(Duration.days(365)),
        CacheControl.immutable(),
      ],
      prune: true,
    });
    const images = new BucketDeployment(this, 'WebImagesDeployment', {
      sources: [source],
      destinationBucket: bucket,
      exclude: ['*'],
      include: [`${IMAGES_DIR}/*`],
      cacheControl: [CacheControl.setPublic(), CacheControl.maxAge(IMAGES_MAX_AGE)],
      prune: true,
    });
    const pages = new BucketDeployment(this, 'WebDeployment', {
      sources: [source],
      destinationBucket: bucket,
      exclude: [`${HASHED_ASSETS_DIR}/*`, `${IMAGES_DIR}/*`],
      cacheControl: [CacheControl.noCache()],
      distribution,
      distributionPaths: ['/*'],
      prune: true,
    });
    // The new index.html must never point to bundles that are not uploaded yet.
    pages.node.addDependency(assets, images);
  }
}
