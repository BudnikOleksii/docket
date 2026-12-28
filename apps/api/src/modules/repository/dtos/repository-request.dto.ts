import { ApiProperty } from '@nestjs/swagger';

export class RepositoryRequestDto {
  @ApiProperty({
    type: String,
    description: '`owner/name`, or the address of the repository on GitHub',
    example: 'https://github.com/owner/name',
  })
  repository!: string;
}
