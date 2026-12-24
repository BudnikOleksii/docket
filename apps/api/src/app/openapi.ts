import type { INestApplication } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';

import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const CONTROLLER_SUFFIX_PATTERN = /Controller$/u;

/** `HealthController.check` becomes `healthCheck`: the name of the function in the generated client. */
export const buildOperationId = (controllerName: string, methodName: string): string => {
  const resource = controllerName.replace(CONTROLLER_SUFFIX_PATTERN, '');

  return [
    resource.charAt(0).toLowerCase(),
    resource.slice(1),
    methodName.charAt(0).toUpperCase(),
    methodName.slice(1),
  ].join('');
};

export const buildOpenApiDocument = (app: INestApplication): OpenAPIObject =>
  SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Docket API').build(), {
    operationIdFactory: buildOperationId,
  });
