# Real Estate Lead Triage

**[▶ Watch the 70-second demo](https://youtu.be/-7ZJ7Gyoj8U)**

A residential agent gets 20 inbound leads a day. Sorting them takes about an hour. This ranks them in about two minutes, unattended — and catches the ones with broken contact details before they're lost.

*The one-hour figure is an assumption, not a measurement. See [What it doesn't do](#what-it-doesnt-do).*

## Available on Upwork

Need this workflow customized for your business?

[View the fixed-price AI lead triage project on Upwork](https://www.upwork.com/services/product/development-it-an-ai-powered-n8n-workflow-to-score-and-prioritize-real-estate-leads-2085610887350022829?ref=project_share&tier=0)

## What it does

- Places leads scoring 4 or 5 with high urgency in `CALL TODAY`, giving agents a specific first-call list.
- Separates the remaining reviewed leads into `EMAIL THIS WEEK` and `NURTURE` groups.
- Flags missing or invalid contact details before an agent wastes time trying to follow up.
- Produces one ranked brief per run and a reply draft for every lead scoring 4 or 5. Drafts stay under human control.

## How it works

```
Inbound leads (20)
      ↓
Rule-based scoring          ← facts only, no AI
      ↓
Score >= 2 ?
      |-- No  (5 leads) --> stop, no AI cost
      ↓ Yes (15 leads)
Message analysis            ← AI reads intent and urgency
      ↓
Adjust by -1 / 0 / +1       ← AI cannot override the rules
      ↓
Rank and group ---+---> Daily brief (Call today / Email / Nurture)
                  +---> Reply drafts (score 4-5, agent reviews)
```

## Design decisions

### Keep the rules layer separate from the AI layer

Known facts such as financing status, buying timeline, an existing agent, and a large budget mismatch have consistent business meanings. Those facts are scored with fixed rules. AI is reserved for language that requires interpretation, such as whether a buyer sounds genuinely urgent or is only browsing.

The reason for the separation is accountability. A client can ask, "Why did this lead receive a 5?" and get a concrete answer tied to the original inquiry and the visible rules in [`score-rules.js`](score-rules.js). The score is not the result of an unexplained judgment hidden inside a model.

### Do not use AI on the lowest-scoring leads

The weakest inquiries are already clear from the available facts: no financing, no timeline, no budget, and almost no message. Sending those for further interpretation adds cost without changing the follow-up decision.

Five of the 20 sample leads stop here — a quarter of the batch never reaches a paid API call. At 500 leads a month, that is 125 calls saved on this stage alone. Paid analysis stays focused on leads an agent may actually contact.

### Limit AI to a one-point adjustment

Language can reveal context that form fields miss — a job start date, a lease ending, two recently lost offers. It should not overturn the underlying qualification rules.

So AI can move the score by `-1`, `0`, or `+1` and no further. An unqualified lead cannot jump to the top on enthusiastic wording, and a well-qualified buyer cannot be discarded on a bad interpretation. Its influence is bounded, so the behavior stays predictable.

### Explicitly prohibit invented listing status and scheduling claims

A polished draft is harmful if it confidently states something the agent has not verified. The first version turned a buyer's leaseback request into a seller's commitment — it changed a question into a promise, and it read perfectly well while doing so.

The reply instructions now state that the system does not know whether a property is available, what a seller will accept, or what is on the agent's calendar. Drafts must say those details will be confirmed, and proposed meeting times must be presented as options, not booked appointments.

## What it doesn't do

- It does not collect live leads from a website, CRM, or ad platform. The project uses an included sample set.
- It does not send emails, make calls, or book appointments. Reply drafts require agent review and manual sending.
- A full run takes about two minutes for 20 leads, because the 25 AI calls run one after another. It runs unattended, so the agent opens a finished brief rather than waiting for one.
- It does not know live listing availability, seller terms, or calendar availability, and it deliberately avoids claiming that it does. Proposed meeting times are AI-generated placeholders, not real openings.
- Listing prices and qualification rules are sample settings, not a live MLS feed. They must be adapted per brokerage and market.
- Scoring thresholds are tuned to this sample batch. On real lead flow they will need recalibration — see below.
- The lowest-scoring leads stop after screening. They are not yet saved to a long-term nurture list or included in the daily brief.
- Scope is buyer inquiries. Seller leads, rentals, commercial property, fair-housing review, and brokerage compliance are not covered.

## Adapting this to a brokerage

The scoring thresholds in this demo are tuned to a sample batch, not to real lead flow. Before going live, I run the rules against 30 days of a client's actual inquiries and adjust until the `CALL TODAY` list is a realistic morning's work — usually three to five leads, not fifteen.

The rules themselves come from the client, not from me. What counts as a strong lead differs by market and by team. My part is turning those judgments into something that runs every morning without anyone thinking about it.

## Setup

Requirements: an n8n installation with the DeepSeek and LangChain nodes used by the imported workflow, access to the configured `deepseek-v4-flash` model, a DeepSeek API key with available credit, and outbound internet access. Tested on n8n 2.31.6. Older versions may reject some node typeVersions on import.

1. Import `workflow-lead-triage.json` into n8n.
2. Add a valid DeepSeek credential to both chat-model steps.
3. Run the workflow manually. The 20 sample leads are already included.
4. Open the `Build Brief` output for the ranked action list, and each `Draft Reply` output for the email drafts.

Before client use: replace the sample lead source and listing table, then update the agent name, market, and scoring rules.

The standalone `.js` and `.txt` files are readable copies of the scoring, brief-building, and writing instructions used inside the workflow.
