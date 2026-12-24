import type { PipeTransform } from '@nestjs/common';

import { BadRequestException, Injectable } from '@nestjs/common';

import { checkIsTimeZone } from './calendar-day';

@Injectable()
export class TimeZonePipe implements PipeTransform<unknown, string> {
  transform(value: unknown): string {
    if (!checkIsTimeZone(value)) {
      throw new BadRequestException('timeZone must be an IANA time zone, for example Europe/Kyiv');
    }

    return value;
  }
}
