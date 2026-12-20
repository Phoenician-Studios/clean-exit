import { z } from "zod";
import { MoveFact, TaskTemplate } from "./task-template";

export const LibraryCategory = z.enum([
  "pets",
  "vehicles_and_id",
  "money_and_insurance",
  "home_services",
  "family_and_school",
  "health",
]);
export type LibraryCategory = z.infer<typeof LibraryCategory>;

export const LibraryTaskTemplate = TaskTemplate.extend({
  category: LibraryCategory,
  /** If set, a Rule adds this task automatically when the move fact is true. */
  addedWhen: MoveFact.optional(),
});
export type LibraryTaskTemplate = z.infer<typeof LibraryTaskTemplate>;

/**
 * Library Tasks: optional tasks the Renter picks from, grouped by category. Tasks with
 * addedWhen are also added by a Rule. Must not repeat a Core Task.
 * Content is reviewed by a person before release.
 */
export const LIBRARY_TASKS = [
  // Pets
  {
    id: "pet_check_new_home_rules",
    category: "pets",
    addedWhen: "has_pets",
    title: "Confirm your new home's pet rules and fees",
    why: "Pet deposits, monthly pet rent and breed or size limits vary a lot between rentals.",
    howTo:
      "Ask the new landlord for the pet policy in writing: deposit, monthly fee, limits and any paperwork they need from your vet.",
    anchor: "moving_day",
    offsetDays: -30,
    ifPastDue: "due_today",
    adjustedBy: [
      {
        source: "move_fact",
        key: "new_home_known",
        effect:
          "Until the New Home is known, the task reminds the Renter to ask about pets when applying.",
      },
    ],
  },
  {
    id: "pet_vet_records",
    category: "pets",
    addedWhen: "has_pets",
    title: "Get your pet's vet records",
    why: "New landlords and new vets often ask for vaccination records.",
    howTo:
      "Ask your vet for a copy of vaccination and medical records, and refill any medication so it lasts through the move.",
    anchor: "moving_day",
    offsetDays: -14,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "pet_moving_day_plan",
    category: "pets",
    addedWhen: "has_pets",
    title: "Plan where your pet stays on Moving Day",
    why: "Open doors and strangers carrying boxes are how pets get out or get hurt.",
    howTo:
      "Book a sitter or daycare, or set up one closed room with food, water and a sign on the door.",
    anchor: "moving_day",
    offsetDays: -3,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "pet_update_microchip",
    category: "pets",
    addedWhen: "has_pets",
    title: "Update your pet's microchip and tags",
    why: "A lost pet in a new neighborhood is only returned if the chip has your new address.",
    howTo: "Log in to the microchip registry and update your address and phone. Order a new tag.",
    anchor: "moving_day",
    offsetDays: 3,
    ifPastDue: "due_today",
    adjustedBy: [],
  },

  // Vehicles and ID
  {
    id: "new_state_drivers_license",
    category: "vehicles_and_id",
    addedWhen: "state_change",
    title: "Get a driver's license in your new state",
    why: "New residents have a limited time, often 30 to 90 days, to switch their license.",
    howTo:
      "Check your new state's DMV site for the deadline and documents (usually ID, proof of address and your old license), then book an appointment.",
    anchor: "moving_day",
    offsetDays: 30,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "new_state_vehicle_registration",
    category: "vehicles_and_id",
    addedWhen: "state_change",
    title: "Register your car in your new state",
    why: "Registration and insurance have to match the state you live in.",
    howTo:
      "Check the DMV deadline and whether an inspection is needed first. Tell your car insurer about the move at the same time.",
    anchor: "moving_day",
    offsetDays: 30,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "update_license_address",
    category: "vehicles_and_id",
    title: "Update the address on your license",
    why: "Most states require it within a few weeks of moving, even within the state.",
    howTo: "Most states let you change your address online on the DMV site.",
    anchor: "moving_day",
    offsetDays: 10,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "update_voter_registration",
    category: "vehicles_and_id",
    title: "Update your voter registration",
    why: "You need to be registered at your new address to vote there.",
    howTo: "Use vote.gov to find your state's registration page and update your address.",
    anchor: "moving_day",
    offsetDays: 14,
    ifPastDue: "due_today",
    adjustedBy: [],
  },

  // Money and insurance
  {
    id: "set_moving_budget",
    category: "money_and_insurance",
    title: "Set a moving budget",
    why: "Quotes are easier to judge when you know what you can spend.",
    howTo:
      "Add up movers or truck, supplies, deposits for the new place, cleaning and a cushion for surprises. Enter it so quotes are compared against it.",
    anchor: "moving_day",
    offsetDays: -35,
    ifPastDue: "skip",
    adjustedBy: [],
  },
  {
    id: "move_renters_insurance",
    category: "money_and_insurance",
    title: "Move your renters insurance",
    why: "Your belongings need cover in transit and at the new place from the first day.",
    howTo:
      "Ask your insurer to move the policy to your new address from Moving Day, and check whether it covers items while they're on the truck.",
    anchor: "moving_day",
    offsetDays: -7,
    ifPastDue: "due_today",
    adjustedBy: [],
  },

  // Home services
  {
    id: "declutter",
    category: "home_services",
    title: "Sell, donate or toss what you won't move",
    why: "Every box you don't move saves packing time and moving cost.",
    howTo:
      "Go room by room. List what's worth selling, book a donation pickup for the rest, and check your city's rules for bulk trash.",
    anchor: "moving_day",
    offsetDays: -28,
    ifPastDue: "skip",
    adjustedBy: [],
  },
  {
    id: "get_packing_supplies",
    category: "home_services",
    title: "Get boxes and packing supplies",
    why: "Running out of boxes the night before is the most common moving-week panic.",
    howTo:
      "Plan for about 10 boxes per room, plus tape, markers and padding. Grocery and liquor stores often give boxes away.",
    anchor: "moving_day",
    offsetDays: -21,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "reserve_elevator_parking",
    category: "home_services",
    title: "Reserve the elevator or parking for the truck",
    why: "Many buildings require a booked elevator and a spot for the truck, and charge fines without one.",
    howTo:
      "Ask both buildings' management about move-in and move-out rules, booking the service elevator and where the truck can park.",
    anchor: "moving_day",
    offsetDays: -7,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "cancel_local_services",
    category: "home_services",
    title: "Cancel or move local memberships and deliveries",
    why: "Gyms, meal kits and local subscriptions keep charging after you leave.",
    howTo:
      "List anything tied to your current address, then cancel it or change the address. Check notice periods for gym contracts.",
    anchor: "moving_day",
    offsetDays: -7,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "ask_about_locks",
    category: "home_services",
    addedWhen: "new_home_known",
    title: "Ask whether the locks were changed at your new home",
    why: "Previous tenants may still have keys.",
    howTo:
      "Ask the new landlord when the locks were last changed. Many states require it between tenants, or let you request it.",
    anchor: "moving_day",
    offsetDays: -3,
    ifPastDue: "due_today",
    adjustedBy: [],
  },

  // Family and school
  {
    id: "school_transfer",
    category: "family_and_school",
    title: "Transfer your kids' school records",
    why: "Enrollment can take weeks, and new schools need records before the first day.",
    howTo:
      "Call the new school district about enrollment and the documents they need, then ask the current school to send records.",
    anchor: "moving_day",
    offsetDays: -30,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "moving_day_childcare",
    category: "family_and_school",
    title: "Arrange childcare for Moving Day",
    why: "Moving day goes faster and safer with kids looked after somewhere else.",
    howTo: "Book a sitter, family member or day camp for the whole day, including unloading.",
    anchor: "moving_day",
    offsetDays: -7,
    ifPastDue: "due_today",
    adjustedBy: [],
  },

  // Health
  {
    id: "transfer_prescriptions",
    category: "health",
    title: "Transfer your prescriptions",
    why: "You don't want to run out of medication in the middle of a move.",
    howTo:
      "Refill anything running low before Moving Day, then ask a pharmacy near your new home to transfer your prescriptions.",
    anchor: "moving_day",
    offsetDays: -7,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
  {
    id: "find_new_doctor",
    category: "health",
    addedWhen: "distance_over_100_miles",
    title: "Find doctors near your new home",
    why: "New patient appointments can take weeks to get.",
    howTo:
      "Check which doctors and dentists near your new home take your insurance, and ask your current ones to send your records.",
    anchor: "moving_day",
    offsetDays: 14,
    ifPastDue: "due_today",
    adjustedBy: [],
  },
] as const satisfies readonly LibraryTaskTemplate[];
