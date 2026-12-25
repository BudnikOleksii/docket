import { getSchemaPath } from '@nestjs/swagger';

import { ITEM_STATE } from '@docket/config/src/item/item-state';

import { ItemResponseDto } from './item-response.dto';
import { MergedItemResponseDto } from './merged-item-response.dto';
import { OpenIssueResponseDto } from './open-issue-response.dto';

export type ItemAnswerDto = ItemResponseDto | MergedItemResponseDto | OpenIssueResponseDto;

const ITEM_SCHEMA_PATH_BY_STATE = {
  [ITEM_STATE.Open]: getSchemaPath(ItemResponseDto),
  [ITEM_STATE.Merged]: getSchemaPath(MergedItemResponseDto),
  [ITEM_STATE.OpenIssue]: getSchemaPath(OpenIssueResponseDto),
};

export const ITEM_ANSWER_DTO_LIST = [ItemResponseDto, MergedItemResponseDto, OpenIssueResponseDto];

export const ITEM_ANSWER_SCHEMA = {
  oneOf: Object.values(ITEM_SCHEMA_PATH_BY_STATE).map(($ref) => ({ $ref })),
  discriminator: { propertyName: 'state', mapping: ITEM_SCHEMA_PATH_BY_STATE },
};
