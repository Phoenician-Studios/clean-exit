-- Generated from packages/shared/src/letters by seed.test.ts. Don't edit by hand.
INSERT OR REPLACE INTO letter_template (kind, version, title, subject, body, optional_fields) VALUES
('notice', 1, 'Notice that you''re moving out', 'Notice that I''m moving out of {{oldAddress}}', '{{letterDate}}

{{landlordName}}

Re: Notice that I''m moving out of {{oldAddress}}

Dear {{landlordName}},

This letter is my written notice that I will move out of {{oldAddress}} on {{moveOutDate}}.

Please let me know when we can do the move-out walkthrough, and how you''d like me to return the keys.

Please send my deposit, with an itemized list of any deductions, to my new address: {{newAddress}}

Sincerely,
{{renterName}}', '["newAddress"]'),
('utility_shutoff', 1, 'Ask a utility company to stop service', 'Please stop service at {{oldAddress}}', '{{letterDate}}

{{providerName}}

Re: Stop service at {{oldAddress}}, account {{accountNumber}}

Hello,

Please stop my service at {{oldAddress}} at the end of the day on {{moveOutDate}}, when I move out, and don''t bill me for any use after that.

Please send the final bill to {{newAddress}}.

Thank you,
{{renterName}}', '["newAddress"]'),
('forwarding_address', 1, 'Give your landlord your forwarding address', 'My forwarding address, for {{oldAddress}}', '{{letterDate}}

{{landlordName}}

Re: My forwarding address, for {{oldAddress}}

Dear {{landlordName}},

I moved out of {{oldAddress}} on {{moveOutDate}}. Please send my deposit, with an itemized list of any deductions, to this address:

{{newAddress}}

Sincerely,
{{renterName}}', '[]');
