import type { LetterKind, LetterTemplate } from "./template";

/**
 * The letters' wording. seed.test.ts turns these into seeds/letter-templates.sql; to change
 * one, edit it here, bump its version and rebuild the seed. Plain words a landlord or utility
 * company will recognise, with no claims about the law.
 */
export const LETTER_TEMPLATES: readonly LetterTemplate[] = [
  {
    kind: "notice",
    version: 1,
    title: "Notice that you're moving out",
    subject: "Notice that I'm moving out of {{oldAddress}}",
    body: `{{letterDate}}

{{landlordName}}

Re: Notice that I'm moving out of {{oldAddress}}

Dear {{landlordName}},

This letter is my written notice that I will move out of {{oldAddress}} on {{moveOutDate}}.

Please let me know when we can do the move-out walkthrough, and how you'd like me to return the keys.

Please send my deposit, with an itemized list of any deductions, to my new address: {{newAddress}}

Sincerely,
{{renterName}}`,
    optionalFields: ["newAddress"],
  },
  {
    kind: "utility_shutoff",
    version: 1,
    title: "Ask a utility company to stop service",
    subject: "Please stop service at {{oldAddress}}",
    body: `{{letterDate}}

{{providerName}}

Re: Stop service at {{oldAddress}}, account {{accountNumber}}

Hello,

Please stop my service at {{oldAddress}} at the end of the day on {{moveOutDate}}, when I move out, and don't bill me for any use after that.

Please send the final bill to {{newAddress}}.

Thank you,
{{renterName}}`,
    optionalFields: ["newAddress"],
  },
  {
    kind: "forwarding_address",
    version: 1,
    title: "Give your landlord your forwarding address",
    subject: "My forwarding address, for {{oldAddress}}",
    body: `{{letterDate}}

{{landlordName}}

Re: My forwarding address, for {{oldAddress}}

Dear {{landlordName}},

I moved out of {{oldAddress}} on {{moveOutDate}}. Please send my deposit, with an itemized list of any deductions, to this address:

{{newAddress}}

Sincerely,
{{renterName}}`,
    optionalFields: [],
  },
];

/** The Task each letter completes once it's sent. */
export const LETTER_TASK: Record<LetterKind, string> = {
  notice: "send_notice",
  utility_shutoff: "set_up_utilities",
  forwarding_address: "return_keys",
};
