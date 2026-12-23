# Clean Exit

Helps a renter leave their current home on time and get their deposit back, by turning their lease and their move into a dated plan.

## The move

**Renter**:
The person moving out of a rented home. The only kind of user.
_Avoid_: User, customer, mover, tenant

**Move**:
One **Renter** leaving an **Old Home** for a **New Home** on a **Moving Day**.
_Avoid_: Relocation, move-out (as a noun for the whole thing)

**Old Home**:
The rented home the **Renter** is leaving, governed by the **Current Lease**.
_Avoid_: From address, origin, current place

**New Home**:
The home the **Renter** is moving into. May be unknown while they are still choosing a **Target Rental**.
_Avoid_: To address, destination, new place

**Moving Day**:
The date the **Renter** moves their belongings out of the **Old Home**. Every **Task** is dated relative to it.
_Avoid_: Move date, move-out date

**Phase**:
A stage of a **Move** derived from how far away **Moving Day** is: Planning, Packing, Moving week, Moving day, Settling in.
_Avoid_: Stage, step

## The lease

**Current Lease**:
The rental agreement for the **Old Home**.
_Avoid_: Contract, rental agreement, lease (unqualified when it could mean a new one)

**Lease Questions**:
The six questions a **Renter** answers about their **Current Lease**: lease end, **Notice** period, **Notice** method, **Deposit**, cleaning rules and **Walkthrough**.
_Avoid_: Lease form, lease intake, lease scan

**Lease Answers**:
The **Renter**'s answers to the **Lease Questions**. Each may be "not stated". Only Lease Answers, never the lease file, produce **Tasks**.
_Avoid_: Lease terms, lease data, extracted fields

**Lease Finder**:
The optional helper that highlights sentences in the **Current Lease** likely to answer each of the **Lease Questions**, on the **Renter**'s device.
_Avoid_: Lease reader, lease scanner, AI

**Notice**:
The **Renter**'s written statement to the landlord that they are leaving, given by the method and deadline the **Current Lease** requires.
_Avoid_: Notice to vacate, termination letter

**Deposit**:
Money held by the landlord that the **Renter** wants returned after leaving the **Old Home**.
_Avoid_: Security deposit, bond

**Walkthrough**:
The inspection of the **Old Home** with the landlord at move-out, backed by **Move-out Photos**.
_Avoid_: Inspection, final inspection

**Move-out Photos**:
Dated photos of the **Old Home**'s condition taken by the **Renter** before handing back the keys.
_Avoid_: Evidence, condition photos

## The plan

**Plan**:
The full set of **Tasks** for one **Move**.
_Avoid_: Checklist, timeline, schedule

**Task**:
One thing the **Renter** must do, with a due date relative to **Moving Day**.
_Avoid_: Step, to-do, item

**Core Task**:
A **Task** every **Move** gets, because skipping it costs the **Renter** money or their home.
_Avoid_: Required task, default task

**Library Task**:
An optional **Task** the **Renter** adds from a fixed catalog.
_Avoid_: Extra task, suggestion

**Custom Task**:
A **Task** the **Renter** writes themselves.
_Avoid_: Manual task, user task

**Rule**:
A fixed condition that adds or dates **Tasks** from facts about the **Move**: its **Lease Answers**, the distance between homes, a change of state, or pets.
_Avoid_: Automation, logic, trigger

**State Fact**:
One fact from a state's renter law that the **Plan** or the **Deposit** screens rely on, such as how long the landlord has to return the **Deposit**, with a link to the official statute and the date it was last checked against it.
_Avoid_: State rule (a **Rule** is something else), legal data

**Reminder**:
A prompt to the **Renter** at a set time about a **Task** or about **Moving Day**.
_Avoid_: Notification, alert

## Help from outside

**Provider**:
A local business that does part of a **Move**, such as movers, storage or cleaners.
_Avoid_: Broker, vendor, service, company

**Shortlist**:
The **Providers** a **Renter** is considering for one **Move**, each with a status: Shortlisted, Contacted, Quote received, Booked or Declined.
_Avoid_: Favorites, saved providers

**Quote**:
A **Provider**'s price for their part of a **Move**, compared against the **Move**'s budget.
_Avoid_: Estimate, bid

**Target Rental**:
A rental the **Renter** is considering as their **New Home**, with a status: Saved, Applied, Approved, Lease signed or Rejected.
_Avoid_: Listing, prospect, apartment
