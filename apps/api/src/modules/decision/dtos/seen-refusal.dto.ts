import { ApiProperty } from '@nestjs/swagger';

import type { SeenRefusalCode } from '@docket/config/src/decision/seen-refusal-code';
import { SEEN_REFUSAL_CODE } from '@docket/config/src/decision/seen-refusal-code';

export class SeenRefusalDto {
  @ApiProperty({ enum: Object.values(SEEN_REFUSAL_CODE) })
  code!: SeenRefusalCode;
}
