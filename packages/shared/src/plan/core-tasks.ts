import type { TaskTemplate } from "./task-template";

/**
 * Core Tasks: every Move gets these, because skipping one costs the Renter money or
 * their home. Keep the list short (at most 10). Optional tasks belong in the library.
 * Content is reviewed by a person before release.
 */
export const CORE_TASKS = [
  {
    id: "send_notice",
    title: "Give your landlord written notice",
    why: "Your lease sets a deadline for telling your landlord you're leaving. Miss it and you can owe extra rent.",
    howTo:
      "Write a short letter with your name, address, the date you'll move out and the date your lease ends. Send it the way your lease asks, and keep a copy or a delivery receipt.",
    anchor: "lease_end",
    offsetDays: -60,
    ifPastDue: "due_today",
    adjustedBy: [
      {
        source: "lease_answer",
        key: "notice_days",
        effect: "Due this many days before the lease end, replacing the default 60.",
        whenNotStated: "Uses the state's default notice period from the state rules.",
      },
      {
        source: "lease_answer",
        key: "notice_method",
        effect:
          "Certified mail moves the date 3 days earlier for delivery. The how-to names the method.",
        whenNotStated: "Recommends a written letter the Renter keeps a copy of. No extra days.",
      },
      {
        source: "lease_answer",
        key: "lease_end",
        effect: "Sets the anchor date.",
        whenNotStated:
          "Counts back from Moving Day instead, and asks the Renter to confirm the lease end with the landlord.",
      },
    ],
  },
  {
    id: "book_movers",
    title: "Book movers or a truck",
    why: "Good movers and trucks book up weeks ahead, especially at the end of the month.",
    howTo:
      "Get at least two quotes, ask what's included (stairs, packing, insurance) and get the booking confirmed in writing.",
    anchor: "moving_day",
    offsetDays: -21,
    ifPastDue: "due_today",
    adjustedBy: [
      {
        source: "move_fact",
        key: "distance_over_100_miles",
        effect:
          "Due 30 days before Moving Day instead, since long-distance movers need more notice.",
      },
    ],
  },
  {
    id: "set_up_utilities",
    title: "Switch over your utilities and internet",
    why: "You don't want to pay for power at the old place, or arrive at the new one without it.",
    howTo:
      "Schedule electricity, water, gas and internet to start at your new home on Moving Day, and to stop at your old home the day after you hand back the keys. Internet installs can take two weeks.",
    anchor: "moving_day",
    offsetDays: -14,
    ifPastDue: "due_today",
    adjustedBy: [
      {
        source: "move_fact",
        key: "new_home_known",
        effect:
          "Until the New Home is known, the task only covers stopping service at the Old Home.",
      },
    ],
  },
  {
    id: "forward_mail",
    title: "Forward your mail",
    why: "Deposit refunds and final bills are mailed. Forwarding makes sure they reach you.",
    howTo:
      "Set up mail forwarding with USPS online or at a post office, starting on Moving Day. Then update your address with your bank and employer.",
    anchor: "moving_day",
    offsetDays: -7,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "clean_to_standard",
    title: "Clean to your lease's move-out standard",
    why: "Cleaning is the most common reason landlords keep part of a deposit.",
    howTo:
      "Clean every room once it's empty, including inside the oven, fridge and cabinets. Do anything your lease specifically asks for, and keep receipts for paid cleaning.",
    anchor: "move_out",
    offsetDays: -1,
    ifPastDue: "due_today",
    adjustedBy: [
      {
        source: "lease_answer",
        key: "cleaning_rules",
        effect: "Lists each cleaning, carpet or paint requirement from the lease in the how-to.",
        whenNotStated: "Asks for a standard clean and suggests photos of every room as proof.",
      },
    ],
  },
  {
    id: "move_out_photos",
    title: "Photograph every room",
    why: "Dated photos are your proof of the condition you left the home in.",
    howTo:
      "After cleaning, photograph each room from the doorway and close up: walls, floors, appliances, bathrooms and any damage that was there when you moved in.",
    anchor: "move_out",
    offsetDays: 0,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "walkthrough",
    title: "Do the move-out walkthrough",
    why: "Walking through with your landlord means any problems come up while you can still fix them.",
    howTo:
      "Schedule it for your last day, after cleaning. Bring your photos, note anything the landlord points out, and ask for a copy of their checklist.",
    anchor: "move_out",
    offsetDays: 0,
    ifPastDue: "due_today",
    adjustedBy: [
      {
        source: "lease_answer",
        key: "walkthrough",
        effect:
          "If the lease requires one, the task is to do it. If not, the task becomes optional.",
        whenNotStated:
          'The task becomes "Ask your landlord for a walkthrough", since it protects the deposit either way.',
      },
    ],
  },
  {
    id: "return_keys",
    title: "Return your keys and give your forwarding address",
    why: "In Texas, the landlord doesn't have to return your deposit until you give a forwarding address in writing.",
    howTo:
      "Hand back every key, fob and remote, and get a receipt. Give your new address in writing and keep a copy. Your landlord has 30 days from the day you move out to return the deposit or send a list of deductions, but they don't have to pay until they have your address.",
    anchor: "move_out",
    offsetDays: 0,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
] as const satisfies readonly TaskTemplate[];
