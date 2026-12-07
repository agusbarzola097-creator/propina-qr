import { randomInt } from 'node:crypto';

// Crockford base32: no I, L, O or U.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_LENGTH = 10;
const PATTERN = /^[0-9A-HJKMNP-TV-Z]{10}$/;

export class PublicCode {
  private constructor(readonly value: string) {}

  // 10 symbols of 5 bits each: about 50 bits of randomness, unbiased through randomInt.
  static generate(): PublicCode {
    let value = '';
    for (let index = 0; index < CODE_LENGTH; index += 1) {
      value += ALPHABET.charAt(randomInt(ALPHABET.length));
    }
    return new PublicCode(value);
  }

  static isValid(value: string): boolean {
    return PATTERN.test(value);
  }

  static parse(value: string): PublicCode {
    if (!PublicCode.isValid(value)) throw new Error(`Invalid public code: ${value}`);
    return new PublicCode(value);
  }
}
