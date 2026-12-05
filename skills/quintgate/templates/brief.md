# <Feature title>

<!--
Copy to .quintgate/<slug>/brief.md, fill it in, then run: node .quintgate/qg.mjs brief .quintgate/<slug>/brief.md
Rules (playbook/intake.md):
- Every line traces to a source: a document section, a question id (Q-02) or an assumption.
- Criteria describe what a person can observe, one behaviour per line. No implementation.
- Never add a criterion the sources don't support. Never edit one later to match the code.
Delete these comments when you're done.
-->

## Goal

<One or two sentences: who gets what, and why it matters to the business.>

## Users

- <Actor, e.g. Workspace admin>
- <Actor, e.g. Invited teammate>

## Acceptance criteria

- AC-1: <Actor does X → sees Y.> (source: <spec §2.1 | Q-01 | assumption A-1>)
- AC-2: <…> (source: <…>)

## Spec facts

<!-- Exact values reviewers check character by character: copy, limits, durations, roles, formats, numbers. -->
- SF-1: <Invites expire 7 days after they are sent.> (source: <spec §2.3>)
- SF-2: <The button label is "Send invite".> (source: <design, invite dialog>)

## Out of scope

<!-- The neighbours a helpful developer would build anyway. Reviewers reject anything here. -->
- <Resending an expired invite>
- <Bulk CSV invites>

## Sources

<!-- kind: label — reference. Kinds: spec, design, api, data, other. -->
- spec: <Product spec> — <docs/specs/invites.md#rules>
- design: <Invite dialog> — <https://design.example.com/file/…?node=12-34>
- api: <Invitations API> — <docs/api/openapi.yaml#/paths/~1invites>

## Assumptions

<!-- Decisions you made where no source exists. The human confirms them with the plan. -->
- A-1: <Emails are compared case-insensitively, as everywhere else in the product.>

## Notes

<Glossary, patterns adopted from comparable products and why, anything a reviewer should know.>
