import { ApiProperty } from '@nestjs/swagger';

import type { ProofKind } from '@docket/config/src/item/proof-kind';
import { PROOF_KIND } from '@docket/config/src/item/proof-kind';

export class ProofPlaceDto {
  @ApiProperty({ type: String })
  path!: string;

  @ApiProperty({ type: 'integer' })
  startLine!: number;

  @ApiProperty({ type: 'integer', description: 'The same as the first one for a single line' })
  endLine!: number;

  @ApiProperty({ type: String, description: 'These lines at the reviewed commit on GitHub' })
  url!: string;
}

export class ProofDto {
  @ApiProperty({ enum: Object.values(PROOF_KIND) })
  kind!: ProofKind;

  @ApiProperty({ type: String, description: 'As the review has it' })
  text!: string;

  @ApiProperty({ type: ProofPlaceDto, nullable: true, description: 'Only with the kind FILE' })
  place!: ProofPlaceDto | null;
}
