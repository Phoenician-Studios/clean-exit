import type { LeaseQuestionKey } from "@clean-exit/shared";

/**
 * Three sample leases in different styles, written for tests: an apartment
 * association form, a plain-language lease and a dense legal one. Each lists, per Lease
 * Question, a phrase from the sentence that answers it. They stand in for real leases
 * until the keyword check runs against public ones.
 */
export interface SampleLease {
  name: string;
  paragraphs: string[];
  answers: Record<LeaseQuestionKey, string>;
}

export const SAMPLE_LEASES: SampleLease[] = [
  {
    name: "apartment association form",
    paragraphs: [
      "RESIDENTIAL LEASE AGREEMENT. 1. PARTIES. This Lease Agreement is between Maple Court Apartments (Owner) and the Resident(s) listed below. The dwelling is Unit 214, 1800 Maple Court, Austin, Texas 78704.",
      "2. LEASE TERM. The initial term of the Lease begins on the 1st day of July, 2026 and ends at midnight on the 30th day of June, 2027. Rent is due on the 1st day of each month.",
      "3. SECURITY DEPOSIT. Unless modified by addenda, the total security deposit at the time of execution of this Lease for all Residents in the dwelling is $1,200.00. Any animal deposit is covered by the Animal Addendum.",
      "4. UTILITIES. Resident will pay for all utilities except water and trash. Resident must not allow utilities to be disconnected for any reason during the Lease term.",
      "5. PARKING. Resident may park one vehicle in an assigned space. Vehicles that are inoperable may be towed after written notice is posted on the vehicle.",
      "6. NOTICE OF INTENT TO MOVE OUT. Resident must give Owner at least 60 days' written notice of move-out prior to the end of the Lease term or any renewal period. Oral notice is not sufficient under any circumstances.",
      "7. HOW NOTICE IS DELIVERED. All notices to vacate must be in writing and delivered by hand to the leasing office or sent by certified mail to the Owner's address in Paragraph 1.",
      "8. MOVE-OUT CONDITION. When you move out, the dwelling must be clean, and carpets must be professionally cleaned, with a receipt provided to the Owner. Reasonable wear and tear excepted.",
      "9. MOVE-OUT INSPECTION. Owner will conduct a move-out inspection, and Resident may request to be present for a joint walk-through of the dwelling at a mutually agreed time.",
      "10. PETS. No animals are allowed, even temporarily, unless the Owner has authorized it in writing by signing an Animal Addendum.",
    ],
    answers: {
      lease_end: "ends at midnight on the 30th day of June, 2027",
      notice_days: "at least 60 days' written notice",
      notice_method: "sent by certified mail",
      deposit: "total security deposit",
      cleaning_rules: "carpets must be professionally cleaned",
      walkthrough: "move-out inspection",
    },
  },
  {
    name: "plain-language lease",
    paragraphs: [
      "Lease for 52 Elm Street, Apartment 3. Landlord: Rosa Patel. Tenant: Jordan Lee. Monthly rent: $1,650, paid by bank transfer on the first of the month.",
      "How long this lease lasts. This lease starts on September 1, 2026. It will expire on August 31, 2027 unless we both sign a renewal.",
      "Your deposit. You paid a security deposit of $1,650. I will return it, minus any deductions I list in writing, within 30 days after you move out and give me your new address.",
      "Repairs. Tell me in writing about anything that needs fixing. I will make repairs within a reasonable time. Don't make changes to the apartment without asking me first.",
      "Leaving at the end of the lease. If you don't plan to renew, tell me at least 30 days before the lease ends.",
      "How to tell me. Email is fine for notices, including your notice that you're leaving, at rosa.patel@example.com.",
      "Guests. Guests can stay up to 14 nights in a row. Longer stays need my OK.",
      "Before you leave. Leave the apartment as clean as when you moved in. Fill nail holes, but you don't need to paint.",
      "Smoking. No smoking anywhere in the building or on the balcony.",
    ],
    answers: {
      lease_end: "will expire on August 31, 2027",
      notice_days: "at least 30 days before the lease ends",
      notice_method: "Email is fine for notices",
      deposit: "security deposit of $1,650",
      cleaning_rules: "as clean as when you moved in",
      walkthrough: "",
    },
  },
  {
    name: "dense legal lease",
    paragraphs: [
      "THIS LEASE is made by and between Lone Star Residential Holdings, LLC, a Texas limited liability company (Lessor), and the undersigned (Lessee), for the premises located at 900 Congress Avenue, Unit 12B, Houston, Texas 77002 (the Premises).",
      "ARTICLE 1. TERM. The term of this Lease shall commence on March 1, 2026 (the Commencement Date) and shall terminate on February 28, 2027 (the Expiration Date), unless sooner terminated as provided herein.",
      "ARTICLE 2. RENT. Lessee shall pay to Lessor monthly rent of $2,100.00 in advance on or before the first day of each calendar month, without demand, deduction or set-off.",
      "ARTICLE 3. DEPOSIT. Upon execution hereof, Lessee shall deposit with Lessor the sum of $2,100.00 as a security deposit, which shall be held by Lessor as security for the faithful performance of Lessee's obligations hereunder.",
      "ARTICLE 4. RENEWAL AND TERMINATION. This Lease shall automatically renew on a month-to-month basis unless either party delivers to the other written notice of termination not less than forty-five (45) days prior to the Expiration Date.",
      "ARTICLE 5. NOTICES. Any notice required or permitted hereunder shall be in writing and shall be deemed given when delivered personally or three (3) days after deposit in the United States mail, certified, return receipt requested.",
      "ARTICLE 6. USE. The Premises shall be used solely as a private residence and for no other purpose whatsoever.",
      "ARTICLE 7. SURRENDER. Upon the expiration or termination of this Lease, Lessee shall surrender the Premises broom clean and in the same condition as received, ordinary wear and tear excepted, and shall repaint any walls Lessee has painted.",
      "ARTICLE 8. INSPECTION. Lessor and Lessee shall jointly inspect the Premises within three (3) days prior to surrender and shall record the condition thereof on Lessor's standard checklist.",
      "ARTICLE 9. ASSIGNMENT. Lessee shall not assign this Lease or sublet the Premises or any part thereof without the prior written consent of Lessor.",
    ],
    answers: {
      lease_end: "shall terminate on February 28, 2027",
      notice_days: "not less than forty-five (45) days prior",
      notice_method: "certified, return receipt requested",
      deposit: "as a security deposit",
      cleaning_rules: "surrender the Premises broom clean",
      walkthrough: "jointly inspect the Premises",
    },
  },
];
