# Healthcare CRM — Complete Feature Document

> **Platform:** WhatsApp-CRM · Business Segment: Healthcare (Clinics, Hospitals, Multi-Doctor Practices)
> **Document purpose:** Comprehensive feature reference — problems solved, how the app solves them, and a detailed breakdown of every feature available to healthcare businesses.

---

## 1. Problems Healthcare Businesses Face — and How the App Solves Them

| # | The Problem | How the App Solves It |
|---|---|---|
| 1 | **Phone-tag for appointments.** Staff spend hours calling patients to book, confirm, and remind. | Patients book 24/7 via a shareable booking link or by scanning a QR code. WhatsApp confirmations and automated reminders go out without any staff action. |
| 2 | **No-shows drain revenue.** Patients forget appointments; slots go empty. | The app sends a 1-day reminder, a 2-hour reminder, and a 1-hour reminder automatically. Staff can fire an instant WhatsApp reminder from one click. No-shows receive a "We missed you" message with a one-tap rebooking link. |
| 3 | **Chaotic front-desk queues.** Patients crowd the reception without knowing when they will be seen. | A live token queue assigns each patient a numbered token. A waiting-room TV screen (or any browser) shows "Now Serving" in real time. Patients receive WhatsApp updates when they are called in and when their visit is done. |
| 4 | **Prescription writing is slow and error-prone.** Doctors dictate or hand-write; pharmacists struggle to read it. | The doctor dictates verbally (voice-to-prescription) or types a chief complaint and AI drafts the full prescription — medicines, dosage, duration, diagnoses, follow-up advice — in seconds. The doctor reviews and approves every line before the prescription is finalized. |
| 5 | **Patients lose paper prescriptions.** | Every finalized prescription is sent as a branded PDF to the patient over WhatsApp. The PDF contains a QR code the patient scans to retrieve their prescription any time. |
| 6 | **Generic prescription paper has no clinic identity.** | The prescription carries the clinic logo, name, address, phone, accent colour, clinic stamp, and each doctor's digital signature — all configurable without developer help. |
| 7 | **Multi-doctor practices have no shared visibility.** Each doctor works in a silo. | Each doctor gets a dedicated login and their own dashboard. The clinic admin sees all doctors, all appointments, and all prescriptions from one view. The live queue is per-doctor so each can be called independently. |
| 8 | **Lead follow-up falls through the cracks.** Enquiries never convert to booked patients. | A visual sales pipeline (Kanban board) tracks every prospect from "Enquiry" to "Patient". Staff drag deals through stages and set follow-up reminders. WhatsApp messages go out directly from the pipeline card. |
| 9 | **Patient engagement stops after the visit.** | The app sends post-visit thank-you messages, 3-day health check-ins, and configurable follow-up sequences. Staff can trigger bulk WhatsApp campaigns to patient segments (e.g. "Annual health check reminder for all patients last seen 12 months ago"). |
| 10 | **No structure for patient-to-clinic WhatsApp conversations.** | A unified shared inbox surfaces all WhatsApp conversations. AI replies to common questions 24/7 using the clinic's own FAQs and training data. Human staff can take over any conversation at any time. |
| 11 | **Collecting patient intake info before the consultation is manual.** | The booking flow collects symptoms, allergies, current medications, medical history and urgency level digitally, before the patient even arrives. The doctor sees this pre-filled in the consultation workspace. |
| 12 | **WhatsApp template approvals are a black box.** | The app manages Meta template submissions, shows approval/rejection status in real time, and auto-polls for updates every 30 seconds. |

---

## 2. Complete Feature List

---

### Feature 1 — QR Code for Appointment Booking

**What it does**

Every clinic gets a unique, shareable booking link. The Setup wizard generates a QR code for that link. Patients scan it with any phone camera — no app download, no login — and land on a branded booking page.

**On the booking page, the patient:**
- Selects the doctor (or department)
- Picks an available date — the page shows only the doctor's real working hours and blocks dates they are off
- Selects one of the available 15/30/60-minute time slots
- Enters their name, phone number, and chief complaint
- Optionally fills a pre-visit intake form (allergies, current medications, past history, urgency)

**After booking:**
- A WhatsApp confirmation message lands on the patient's phone immediately
- The appointment appears on the clinic's appointments board in real time
- The patient receives a queue token number

**QR standee use case:** Clinics print the QR code on a standee at the reception, on visiting cards, or on the clinic's signboard. Walk-in patients scan it, book a slot, and join the digital queue — no paperwork.

**Booking link card** is accessible from the Appointments page and from Business Setup. Staff can copy the link or open it in a new tab for preview.

---

### Feature 2 — Live Queue Management

**What it does**

A real-time token board that shows the front desk and each doctor exactly who is waiting, who is with the doctor, and who has been seen.

**How tokens work**
- Each booked appointment gets a token number for the day
- Tokens are grouped by time period (Morning / Afternoon / Evening)
- States: `Waiting` → `Called in (With Doctor)` → `Done` or `No-show`

**Front-desk controls**
- **Call in** — marks the patient as "With Doctor" and broadcasts to the waiting-room screen
- **Done & call next** — one press marks the current patient as done and calls the next token (the most common action; also available via keyboard shortcut `N`)
- **No-show** — patient didn't turn up; sends them a WhatsApp "We missed you" message
- **Back to queue** — reinstates a no-show or cancelled token if the patient arrives late
- **Move token** — reassigns a slot to a different time (if the schedule allows)

**Live waiting-room screen**
- A separate public display URL renders a "Now Serving: Token #12 — Dr. Sharma" screen
- Any TV or tablet in the waiting room opens this URL; it updates itself without refresh
- Staff can reset the display link at any time (e.g. if the URL was shared accidentally)

**Live indicators**
- A green "Live" badge and pulsing dot shows when the socket is connected (updates are instant)
- Reconnects automatically; falls back to polling every 15 seconds when the socket is down
- A consultation timer shows how long the current patient has been with the doctor

**Filters and search**
- Filter by state: Waiting / With Doctor / Done / No-show / Free slots
- Search by token number or patient name

**WhatsApp notifications toggle**
- Staff can switch WhatsApp notifications on/off per session
- When on: patients receive WhatsApp updates when called in, when done, and when marked no-show

**Multi-doctor support**
- Each doctor has their own queue tab
- The queue board shows one doctor at a time; switch between doctors with a click
- The waiting-room screen can show a specific doctor or all doctors

**Date navigation**
- Browse yesterday, today, tomorrow, or any date
- Past-day view is read-only (corrections still allowed)

**Keyboard shortcuts** (`N` = call next / done, `/` = search, `T` = jump to today, `Esc` = clear filters)

---

### Feature 3 — Automated Reminders and Patient Conversion Sequences

**Appointment reminders (automatic, no staff action needed)**

| Trigger | Message sent |
|---|---|
| Booking confirmed | Confirmation message with date, time, doctor, token number |
| 1 day before | Appointment reminder |
| 2 hours before | "Your appointment is in 2 hours" |
| 1 hour before | Final reminder |
| Patient does not show | "We missed you — rebook in one tap" with booking link |
| Visit completed | Thank-you message + feedback request |
| 3 days after visit | Health check-in |

**Manual on-demand reminder**
- Staff click the bell icon on any "Waiting" or "Scheduled" appointment to send an instant WhatsApp reminder
- Bulk: select multiple appointments → "Send reminder" — the app sends to all eligible patients in one action

**Follow-up panel (re-booking conversions)**
- After every completed consultation, the system tracks whether a follow-up was recommended
- A dedicated Follow-ups panel on the Consultations page shows all patients due for a follow-up
- Staff can send a WhatsApp message directly from the panel row
- Closed (completed) follow-ups move to a "Closed" tab for audit

**Patient win-back sequences**
- Inactive patients (no visit in 6 / 12 months) can be targeted via bulk WhatsApp campaigns
- Message templates include "It's been a while — book your check-up" with a direct booking link

---

### Feature 4 — Smart Prescription Generation with AI

**Four ways to build a prescription**

1. **Manual entry** — doctor types every field directly in the consultation workspace
2. **Voice dictation** — doctor speaks; the app records the consultation audio (doctor + patient), transcribes it, and pre-fills the form with medicines, dosage, diagnoses, advice and follow-up
3. **AI from chief complaint** — doctor enters the main reason for the visit; AI drafts the entire prescription (medicines, dosage, duration, diagnoses, ICD-10 codes, investigations, advice, follow-up days) using the patient's age, sex, allergies, current medications and past history
4. **Hybrid** — start from AI or voice, then edit individual lines by hand

**Consultation workspace fields**

- **Chief complaint** — symptom, duration, severity
- **Vitals** — temperature, BP, weight, height, SpO₂, pulse, BMI (auto-calculated)
- **Examination notes**
- **Diagnoses** — with ICD-10 code, free-text, and AI/voice/manual source tag
- **Medicine lines** — name, type (tab/syp/inj/drops/cream/other), dosage, frequency (1-0-1, etc.), duration, meal instruction, quantity (auto-calculated from duration × frequency), special instructions
- **Investigations** — ordered tests
- **Treatment plan**
- **Advice** — diet, rest, lifestyle, activity restrictions, follow-up days
- **Follow-up** — specific day recommendation

**AI safety model**
- Every AI-suggested line is tagged "unconfirmed" — displayed with a visual flag
- The doctor must explicitly confirm each diagnosis and each medicine before the prescription can be finalized
- Drugs that may conflict with the patient's known allergies are flagged automatically

**Voice dictation pipeline**
- Records the consultation room audio
- Down-mixes to 16 kHz mono, filters low-frequency room noise, compresses to bring the patient's quieter voice level up
- Sends the processed WAV to the AI model for clinical transcription
- Pops the suggestion into the form as unconfirmed lines for the doctor to review

**Finalization**
- Doctor reviews all lines, removes or edits any AI suggestion, then clicks "Finalize"
- System validates that at least one medicine or diagnosis is present, all required fields are filled, and the doctor's signature is on file
- Prescription is locked (medical record — cannot be edited after finalization)
- Prescription status moves to "Finalized" on the consultations board

---

### Feature 5 — Auto Prescription Sending over WhatsApp

**Delivery flow**
1. Doctor finalizes the prescription
2. App generates a branded A4 PDF (see Feature 6 for branding details)
3. PDF is sent to the patient's WhatsApp number automatically — no staff action needed
4. The consultations board shows a delivery status badge: Pending / Sent / Delivered / Read / Failed

**QR code on prescription**
- Every prescription PDF contains a unique QR code in the footer
- Patients scan it with any phone camera to retrieve the prescription at any time — no account, no app required
- The QR links to a secure web page that displays the prescription digitally

**Manual resend**
- If delivery fails (patient's phone is off, number changed, etc.), staff can resend from the consultation record
- The prescription page on the consultation shows the full delivery history

**Download and print**
- The doctor or staff can download the PDF from the consultation record and print it at the front desk

---

### Feature 6 — Prescription on Clinic Brand (Logo, Signature, Stamp, QR)

**Clinic-level branding (set once by the admin)**

| Field | Where it appears |
|---|---|
| Clinic / hospital name | Bold heading, top of every prescription |
| Full address | Under the clinic name |
| Phone, email, website | Contact line |
| Medical registration number | Below contact |
| Logo (PNG/JPG, up to 1 MB) | Top-left of the prescription header |
| Clinic stamp (transparent PNG) | Bottom of every page, next to the doctor's signature |
| Accent colour (hex) | Prescription heading, medicine table header, section lines |
| Header style (Classic / Minimal) | Controls the visual layout of the header |
| Footer text | Bottom of every page (e.g. "Not valid for medico-legal purposes") |

**Per-doctor details**

Each doctor in the clinic sets:
- **Medical registration number** — printed under their name
- **Qualification** — MBBS, MD, etc.
- **Specialization** — shown on the right side of the header
- **Designation** — Consultant, Senior Resident, etc.
- **Digital signature** — uploaded as PNG or JPG (1 MB max); printed at the bottom of every prescription they finalize

**Live preview**
- The settings page shows an approximate A4 preview that updates in real time as fields and images are changed — no save/refresh cycle

**Doctor's own login**
- A doctor who logs in sees only their own signature slot
- Clinic branding (logo, stamp, accent) is shown read-only in their preview
- The admin manages all clinic-level branding; each doctor manages only their signature

**QR code on prescription**
- Generated automatically on every finalized PDF
- Encodes a unique URL to the prescription's secure retrieval page
- Patients show the QR at a pharmacy or specialist for instant access to their prescription

---

### Feature 7 — Multi-Doctor Dedicated Dashboards

**Clinic admin view**
- Sees all doctors, all appointments, all consultations, all prescriptions
- Full access to Business Setup, Prescription Settings, Patient records, Analytics
- Can create/edit/delete any record

**Doctor login**
- Each doctor has a separate login with their own credentials
- After login, the doctor lands on a view filtered to their own patients and appointments
- The live queue shows their tokens; "Call in" and "Done" affect only their queue
- The consultation workspace is theirs only: they cannot see another doctor's drafts
- Prescription settings show only their own signature (clinic branding is read-only)
- Cannot delete appointment records (admin-only action to protect medical records)

**Doctors directory (Business Setup → Step: Doctors)**
- Admin adds doctors with: name, qualification, specialization, departments, photo
- Each doctor's working hours are configured per day of the week (open/closed toggle, start time, end time, slot duration)
- A doctor can belong to multiple departments (Cardiology, Paediatrics, etc.)
- Login access is toggled separately — a doctor can be in the directory without having a system login

**Department management**
- Admin creates departments (Cardiology, Orthopaedics, Paediatrics, etc.)
- Appointments and consultations filter by department
- The live queue supports department-level filtering

**Healthcare dashboard (overview)**
- Today's appointments count
- Pending consultations
- In-progress consultations
- Completed today
- Prescriptions awaiting review
- Average consultation time (minutes)
- Activity feed of recent events

---

### Feature 8 — Bulk WhatsApp Campaigns

**What it does**

Send a WhatsApp message to a selected list of contacts (or the entire patient database) in a single campaign, using an approved Meta template.

**Campaign creation wizard**

1. **Name the campaign**
2. **Select audience** — from saved contact lists, tags, pipeline stage, or manual selection
3. **Pick a template** — choose from your approved WhatsApp templates
4. **Personalize variables** — map {{1}}, {{2}} etc. to contact fields (name, appointment date, doctor name, etc.)
5. **Schedule or send now** — campaigns can be sent immediately or scheduled for a future date and time
6. **Review and launch**

**Campaign tracking**

Each campaign shows live delivery metrics:
- Sent count
- Delivered count and % (delivery rate bar)
- Read count and % (read rate bar)
- Failed count

Statuses: Draft / Scheduled / Running / Paused / Completed / Failed

**Controls**
- Pause a running campaign
- Resume a paused campaign
- Cancel before it completes
- Rename a campaign

**Healthcare-specific use cases**
- Seasonal health awareness messages ("Get your flu shot — book now")
- Annual check-up reminders for patients not seen in 12 months
- Post-discharge follow-up for all patients discharged last week
- Promotional campaigns for new services (dental camp, blood test package, etc.)

---

### Feature 9 — Custom WhatsApp Template Creation

**What it does**

Build, submit, and manage WhatsApp Business message templates without leaving the app.

**Template builder**

- **Category:** Marketing, Utility, Authentication
- **Language:** English, Hindi, and other supported locales
- **Header:** None / Text / Image / Video / Document
- **Body text:** Rich-text with {{variable}} placeholders, bold, italic, and line breaks; character counter
- **Footer text:** Optional disclaimer or unsubscribe notice
- **Buttons:** Quick reply, URL (with dynamic path variable), Phone number call button — up to 3 buttons per template

**Variable preview**
- Sample values can be entered for each {{variable}} so the preview shows realistic content
- Phone preview panel renders the template exactly as it will appear in a WhatsApp conversation

**Starter templates library**
- Pre-built templates for common healthcare scenarios (appointment confirmation, prescription ready, follow-up, health check reminder) can be loaded and customized

**Submission and status tracking**
- Submitting sends the template to Meta for review
- Status: Pending / Approved / Rejected — polled automatically every 30 seconds
- Rejected templates show the rejection reason from Meta
- Approved templates are immediately available for campaigns and automation

**Management**
- Edit a template (creates a new revision; the old one remains until approved)
- Duplicate a template as a starting point for a new one
- Delete unused templates

---

### Feature 10 — Sales Pipeline

**What it does**

A visual Kanban-style sales pipeline to track every potential patient from first enquiry through to converted patient — built on the standard CRM deal model.

**Pipeline board**
- Each stage is a column (e.g. New Enquiry → Interested → Demo Booked → Converted → Lost)
- Deals (leads) are cards that stack inside each column
- Drag a card from one column to the next to change its stage
- Deal value (optional) is displayed on each card; column totals show the value at each stage

**Deal card**
- Patient / contact name
- Assigned doctor or staff member
- Expected value (optional)
- Due date / follow-up reminder
- Last activity timestamp
- Status: Open / Won / Lost

**Deal form (create or edit)**
- Contact selection (links to the patient database)
- Stage assignment
- Expected value and currency
- Due date
- Notes
- Assigned owner (staff member)

**Pipeline settings**
- Admin can create multiple pipelines (e.g. one for outpatient, one for surgical packages)
- Each pipeline has its own configurable stages with custom names and order
- Stages can be marked as "Won" or "Lost" endpoints

**Pipeline analytics**
- Total open deals and total value
- Deals by stage (funnel view)
- Conversion rate
- Average deal age

**Views**
- Board view (Kanban — default)
- List view (table with sortable columns)

**Search and filters**
- Search by patient name or deal title
- Filter by status: Open / Won / Lost

---

### Feature 11 — Flows (WhatsApp Conversation Automation)

**What it does**

Build keyword-triggered or first-message-triggered conversation flows that run automatically on WhatsApp — no code, no developer.

**Flow types**

| Trigger | Use case |
|---|---|
| Keyword | Patient sends "BOOK" → flow starts the booking process |
| First inbound message | New patient sends any message → welcome + FAQ flow starts |
| Manual | Staff triggers a flow for a specific contact |

**Flow builder**

A visual node editor with:
- **Send message** node — text, image, document or interactive buttons
- **Ask question** node — capture a patient's response (name, phone, date preference)
- **Branch / condition** node — route based on the patient's reply or a contact field
- **Action** node — update a contact field, add a tag, move a pipeline deal, create an appointment
- **Wait / delay** node — pause the flow for minutes, hours or days
- **End** node

**AI flow builder**
- Describe the flow in plain language ("Send a welcome message, ask for the patient's preferred doctor, then show available slots for that doctor")
- AI generates a starting flow structure for the user to refine

**Routing mode**
- **Flows-first:** Every inbound message checks flow triggers before the AI assistant
- **AI-first:** AI assistant responds; flows are only triggered by explicit keywords

**Execution tracking**
- Each flow shows total execution count
- The flow runs page shows each individual run: contact, start time, current node, status (running / completed / failed)

**Healthcare-specific flow templates (pre-built)**
- Appointment booking flow
- Symptom checker + triage
- Prescription retrieval
- Health tips series (drip sequence)
- Post-discharge check-in

---

### Feature 12 — Unified WhatsApp Inbox

**What it does**

Every WhatsApp conversation from every patient appears in one shared inbox, routable to any staff member.

**Features**

- **Conversation list** with unread count, last message preview, patient name and phone
- **Message thread** showing full conversation history with delivery/read ticks
- **Reply composer** with support for text, image, document, and template messages
- **Template picker** — search and pick an approved template from within the reply box
- **Contact sidebar** — patient profile, appointment history, pipeline stage, tags, all visible alongside the conversation
- **Message reactions** — emoji reactions visible
- **Reply-to-quote** — reply to a specific message in the thread

**Assignment and routing**
- Conversations can be assigned to specific staff members
- Unassigned conversations appear in a shared queue
- Staff can reassign conversations

**AI auto-replies**
- Outside business hours (or when the AI mode is on), the AI assistant answers common questions using the clinic's FAQs and training data
- Staff can take over any AI-handled conversation at any time

---

### Feature 13 — Patient Records

**What it does**

A complete, searchable patient database covering demographics, medical history, and visit history.

**Patient list**
- Stats: Total patients, new this month, active patients, patients with known allergies, today's appointments
- Search by name, phone, or patient ID
- Filters: status (active/inactive), blood group, has allergies flag, registration date range
- Export to CSV

**Patient profile**
- Personal details: name, age, gender, blood group, phone, email
- Unique patient code (auto-generated)
- Medical alerts: allergies, chronic conditions, current medications
- Appointment history: all past and upcoming appointments with doctor, date, status
- Consultation history: all finalized prescriptions, downloadable as PDF
- WhatsApp conversation history

**Patient ID page (`/healthcare/patients/[id]`)**
- Full medical profile view
- Allergy and drug interaction flags surfaced on each consultation workspace

---

### Feature 14 — Consultation Workspace (Full Clinical Record)

**What it does**

An end-to-end digital consultation record that starts when a patient is called in and closes when the prescription is finalized and sent.

**Workflow**
1. Staff or doctor presses **Start** on the consultation row
2. The workspace opens with the patient's pre-filled intake data (symptoms, allergies, medications from the booking form)
3. Doctor fills vitals, examination, diagnoses, medicines — manually, by voice, or via AI
4. Doctor reviews all lines (AI suggestions require explicit confirmation)
5. Doctor clicks **Finalize** — prescription is locked, PDF is generated, WhatsApp message is sent
6. Status moves to "Completed" on the board

**Queue rail**
- A side panel inside the workspace shows the live queue for the doctor's day
- One click advances to the next patient without leaving the consultation workspace

**Follow-up scheduling**
- Doctor sets follow-up in N days from the consultation workspace
- The follow-up appears in the Follow-ups panel for the clinic

**Consultation log**
- Full history of every status change, who made it, and when — stored as a medical audit trail

---

### Feature 15 — Automations

**What it does**

Event-driven automations that trigger WhatsApp messages or internal actions based on specific conditions — without manual intervention.

**Trigger events (examples)**
- Appointment booked
- Appointment status changed to no-show
- Consultation completed
- Pipeline deal moved to a stage
- Contact tag added
- N days since last visit

**Actions**
- Send a WhatsApp message (using an approved template)
- Send a free-form message (within the 24-hour service window)
- Update a contact field
- Add/remove a tag
- Move a deal stage
- Create a follow-up task

**Automation builder**
- Visual editor: trigger → conditions → action chain
- Each automation can be enabled/disabled
- Logs page shows every execution with timestamp and outcome

---

### Feature 16 — Reviews and Feedback

**What it does**

Collect, manage and promote patient reviews across Google, Practo, and other platforms.

**Review collection**
- After a completed consultation, the thank-you WhatsApp message includes a review request link
- QR codes for review collection can be generated and printed

**Review dashboard**
- All reviews in one place (Google, Practo, etc.)
- Average rating, review count, platform breakdown
- Campaign: bulk review-request messages to past patients

**Analytics**
- Rating trends over time
- Review volume per platform

---

### Feature 17 — AI-Powered WhatsApp Assistant (Setup and Training)

**Business Setup wizard (8 steps)**

1. Clinic info (name, address, contact details)
2. Working hours per day of week
3. Services offered (and their prices, durations)
4. Doctors directory
5. FAQs (question + answer pairs)
6. AI settings (tone, language, response style)
7. Booking link configuration
8. AI training — paste or upload clinic documents; AI processes them into a knowledge base

**AI assistant capabilities**
- Answers patient questions about services, pricing, timing, location, doctors
- Helps patients book appointments (WhatsApp-based booking flow)
- Collects pre-visit intake information
- Escalates to a human when it cannot answer confidently

**AI test chat**
- The Setup wizard includes a live test chat window so the admin can verify responses before going live

---

### Feature 18 — Sequences (Drip Campaigns)

**What it does**

Multi-step, time-spaced WhatsApp message sequences sent to individual contacts or lists.

**Use cases**
- Post-surgery recovery check-in series (Day 1, Day 3, Day 7, Day 14)
- Chronic disease management nudges (diabetes, hypertension)
- Wellness tip series for enrolled patients
- Re-activation sequence for patients not seen in 6 months

**Builder**
- Add steps: message + delay (hours / days)
- Assign contacts or lists to a sequence
- Each step uses an approved template
- Sequences can be paused, edited, and resumed

---

## 3. Summary — Feature Map

```
Healthcare CRM
│
├── Patient Acquisition
│   ├── QR Code for Appointment Booking          [Feature 1]
│   ├── Shareable Booking Link
│   ├── WhatsApp AI Assistant (24/7)             [Feature 17]
│   └── Flows (keyword & first-message triggers) [Feature 11]
│
├── Appointment & Queue Operations
│   ├── Appointment Board (all statuses)
│   ├── Live Queue with Token System             [Feature 2]
│   ├── Waiting-Room Display Screen
│   └── Automated Reminders & No-show Recovery  [Feature 3]
│
├── Clinical Records
│   ├── Patient Database                         [Feature 13]
│   ├── Consultation Workspace                   [Feature 14]
│   ├── Voice-to-Prescription Dictation         [Feature 4]
│   └── AI Prescription Generation              [Feature 4]
│
├── Prescription Delivery
│   ├── Branded Prescription PDF                 [Feature 6]
│   ├── Auto WhatsApp Delivery                   [Feature 5]
│   ├── QR Code on Prescription                 [Feature 5 & 6]
│   └── Prescription Settings (clinic + doctor) [Feature 6]
│
├── Multi-Doctor Support
│   ├── Doctor Logins & Dedicated Views         [Feature 7]
│   ├── Doctors Directory & Schedules           [Feature 7]
│   └── Department Management                   [Feature 7]
│
├── Patient Retention & Conversion
│   ├── Sales Pipeline (Kanban)                 [Feature 10]
│   ├── Follow-up Panel                         [Feature 3]
│   ├── Bulk WhatsApp Campaigns                 [Feature 8]
│   └── Sequences (Drip Campaigns)              [Feature 18]
│
├── Communication
│   ├── Unified WhatsApp Inbox                  [Feature 12]
│   ├── Custom Template Builder                 [Feature 9]
│   └── Automations (event-driven)              [Feature 15]
│
└── Analytics & Trust
    ├── Healthcare Dashboard                    [Feature 7]
    ├── Pipeline Analytics                      [Feature 10]
    └── Reviews & Feedback                      [Feature 16]
```

---

*Document generated from live codebase exploration — reflects the actual implementation in the WhatsApp-CRM-3 project.*
