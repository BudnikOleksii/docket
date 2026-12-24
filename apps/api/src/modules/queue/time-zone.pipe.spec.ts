import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { TimeZonePipe } from './time-zone.pipe';

describe('TimeZonePipe', () => {
  it('passes a known time zone', () => {
    expect(new TimeZonePipe().transform('Europe/Kyiv')).toBe('Europe/Kyiv');
  });

  it.each(['Mars/Base', '', undefined])('rejects %j', (value) => {
    expect(() => new TimeZonePipe().transform(value)).toThrow(BadRequestException);
  });
});
