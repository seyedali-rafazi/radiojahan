import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePersianQuery,
  searchLocalCountries,
} from '../src/features/countries/data/countries.ts';
import {
  formatBitrate,
  formatPersianNumber,
  gregorianToJalali,
  toPersianDigits,
} from '../src/utils/persian.ts';

describe('Persian & country search utilities', () => {
  it('preserves English letter s and normalizes Persian characters & diacritics', () => {
    assert.equal(normalizePersianQuery('Spain'), 'spain');
    assert.equal(normalizePersianQuery('اِتیوپی'), 'اتیوپی');
    assert.equal(normalizePersianQuery('اتحاد قُمُر'), 'اتحاد قمر');
    assert.equal(normalizePersianQuery('آلمان'), 'المان');
    assert.equal(normalizePersianQuery('عربستان\u200cسعودی'), 'عربستان سعودی');
  });

  it('finds countries with letter s and diacritics accurately', () => {
    assert.equal(searchLocalCountries('spain', 5)[0]?.code, 'ES');
    assert.equal(searchLocalCountries('US', 5)[0]?.code, 'US');
    assert.equal(searchLocalCountries('russia', 5)[0]?.code, 'RU');
    assert.equal(searchLocalCountries('sweden', 5)[0]?.code, 'SE');
    assert.equal(searchLocalCountries('اتیوپی', 5)[0]?.code, 'ET');
    assert.equal(searchLocalCountries('استونی', 5)[0]?.code, 'EE');
    assert.equal(searchLocalCountries('اتحاد قمر', 5)[0]?.code, 'KM');
  });

  it('formats Persian digits, numbers, bitrates, and Jalali dates', () => {
    assert.equal(toPersianDigits('128'), '۱۲۸');
    assert.equal(formatPersianNumber(12500), '۱۲٬۵۰۰');
    assert.equal(formatBitrate(128), '۱۲۸ kbps');
    assert.equal(formatBitrate(0), null);
    assert.deepEqual(gregorianToJalali(2025, 3, 21), { jy: 1404, jm: 1, jd: 1 });
  });
});
