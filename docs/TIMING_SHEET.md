# How to use the month-end timing sheet

File: [month-end-timing-sheet.csv](month-end-timing-sheet.csv). Open it in Excel, Numbers or Google Sheets, one copy per agency per month. If formulas show as text, import it with formula detection turned on.

## Two passes

**1. Baseline (their month, their process).** Fill in times this month, minutes each, errors and the hourly cost. Leave the reviewer and approval columns empty.

- Time real work with a timer or a same-day note. Do not accept end-of-month recollection.
- Count interruptions as part of the task they interrupt only if the task caused them.
- Include checking and redoing work done by an outside provider.

**2. Parallel run (same month, our preparation).** Fill in:

- **Nightshift reviewer minutes:** our own checking and fixing time. This drives our margin.
- **Agency approval minutes:** their time to approve or correct. This drives their saving.

Add each month's outside-provider and software fees for these jobs separately when comparing with our price. The sheet counts staff time only.

## Reading the result

Reviewer minutes per property, against the model's assumptions (A$9 revenue, A$55 an hour, A$0.90 software and model cost):

| Minutes per property per month | Gross margin | Meaning |
|---|---|---|
| Above 8.8 | below 0% | Losing money on every property |
| About 3.9 | about 50% | Workable only if still falling |
| About 2.0 or less | about 70% or more | Behaves like a software business |

The agency's saving is **not** their whole current cost. It is that cost, minus what their approval time still costs, minus our fee.

## After three agencies

Replace the assumed figures in [BUSINESS_MODEL.md](BUSINESS_MODEL.md) with measured ones, and check:

- Which three tasks take the most hours? Start there.
- Which tasks have the most errors?
- Do hours rise in line with properties managed? If not, per-property pricing needs rethinking.
