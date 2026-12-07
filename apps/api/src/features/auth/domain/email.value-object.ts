// Emails are stored and compared lowercase and trimmed.
export class Email {
  private constructor(readonly value: string) {}

  static normalize(raw: string): Email {
    return new Email(raw.trim().toLowerCase());
  }
}
