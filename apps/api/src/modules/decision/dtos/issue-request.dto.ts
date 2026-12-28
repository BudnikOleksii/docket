import { ApiProperty } from '@nestjs/swagger';

import { MAX_COMMENT_LENGTH } from '@docket/config/src/decision/comment-text';
import { MAX_ISSUE_TITLE_LENGTH } from '@docket/config/src/decision/issue-title';
import { WHOLE_ROW_KEY } from '@docket/config/src/decision/whole-row-key';

export class IssueRequestDto {
  @ApiProperty({
    type: String,
    description: `The key of a question, or \`${WHOLE_ROW_KEY}\` for a whole row without questions`,
  })
  itemKey!: string;

  @ApiProperty({
    type: String,
    maxLength: MAX_ISSUE_TITLE_LENGTH,
    description: 'Sent to GitHub character by character, like the text',
  })
  title!: string;

  @ApiProperty({
    type: String,
    maxLength: MAX_COMMENT_LENGTH,
    description: 'Not empty, and not beginning with the marker of an agent',
  })
  body!: string;
}
