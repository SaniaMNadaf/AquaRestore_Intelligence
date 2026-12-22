---
name: taste-design-aqurestore
description: Text-only frontend design guidance for AquaRestore Intelligence, adapted from Taste Skill.
---

# AquaRestore frontend design direction

Use this skill when planning, implementing, or reviewing the AquaRestore Intelligence frontend. It is design guidance, not permission to broaden a task. Respect the user's requested scope and the existing application architecture.

## Start with an art direction

Before choosing components or styling, identify the product's audience, task, information density, and emotional tone. State a short design concept and use it to guide typography, color, composition, imagery, and motion.

For AquaRestore, design for a credible environmental intelligence workspace: clear enough for reviewers and decision-makers, detailed enough for researchers and restoration officials, and calm without feeling sterile. Let the requested feature determine the visual character. Do not force every page into the same dashboard layout.

Make visual choices deliberate and specific:

- Establish a recognizable visual idea rather than assembling a default SaaS dashboard.
- Use contrast, scale, alignment, rhythm, whitespace, and selective asymmetry to create composition and hierarchy.
- Give each screen a focal point and a clear reading path. Use grids when they help, not as a substitute for composition.
- Avoid repetitive rows of identical cards, decorative gradients, generic hero sections, and ornamental charts that do not help users act or understand.
- Favor visual originality. Draw from the product's real context and the task at hand; do not imitate a particular site or rely on stock AI-generated motifs.
- Keep environmental imagery or texture secondary to the data, and never imply that a decorative image represents a measured condition or the pilot lake.
- Use restrained details with intent. Every accent, border, icon, texture, or animation should support hierarchy, orientation, or comprehension.

## Typography

Treat type as a core part of the visual identity, not a final polish step.

- Choose a compact, purposeful type system with distinct roles for display, section headings, body copy, labels, and dense data.
- Create hierarchy through size, weight, line length, spacing, and contrast; avoid making every heading bold or every label tiny and faint.
- Keep long-form and explanatory text comfortably readable. Use concise labels without sacrificing clarity.
- Use tabular numerals for aligned readings, dates, and statistical summaries where the chosen typeface supports them.
- Use locally available or already-approved fonts. Do not fetch fonts or add font packages without explicit approval; provide a sensible system-font fallback.
- Check that text remains legible at narrow widths and at browser zoom.

## Composition and interface craft

- Design the whole view, including navigation, content, empty/loading/error states, and responsive behavior. Do not style only the first viewport.
- Establish a consistent spacing and alignment rhythm, but vary emphasis and density to suit the information.
- Prefer clear grouping and meaningful section headings over excessive containers. Avoid enclosing every element in a card.
- Use icons only when their meaning is familiar or paired with a text label. Avoid emoji as interface icons.
- Make controls look and behave like their actual affordance; preserve visible focus, hover, pressed, disabled, and validation states.
- Let useful details create character: carefully composed typography, a considered color system, a distinctive but restrained data visualization, or a clear evidence panel.
- Adapt layouts to available space. Preserve content order and controls on small screens; do not merely shrink a desktop grid.

## Data integrity and trust

Visual polish must never make environmental evidence seem stronger or more certain than it is.

- Show parameter names, values, units, dates, provenance, and sampling context together wherever users need them to interpret an observation.
- Distinguish laboratory measurements, field measurements, satellite-derived observations, and other sources visibly; do not imply they are interchangeable.
- Preserve missing, insufficient, or inconclusive states. Never replace missing data with zero, fabricated readings, or an invented lake-health score.
- Label synthetic examples conspicuously and keep them separate from real lake records.
- Use transparent chart axes, units, date ranges, legends, and meaningful scales. Do not crop or decorate charts to exaggerate change.
- Present comparisons as descriptive evidence, not proof that restoration caused a change. Do not imply that higher or lower is universally better.
- Treat pH separately and show the applicable interpretation range when one is supplied. Do not invent a regulatory threshold.
- Keep caveats, data-quality indicators, and uncertainty close to the result they qualify.

## Accessibility and motion

- Use semantic structure, logical heading order, keyboard-operable controls, visible focus, and accessible names.
- Maintain adequate contrast for text, controls, chart labels, and focus indicators. Do not use color as the only way to encode status or series.
- Respect `prefers-reduced-motion`; provide a usable experience when motion is reduced or unavailable.
- Animate only to clarify state, sequence, or spatial relationships. Keep transitions brief and purposeful; avoid constant motion, scroll-jacking, and animation that obscures or delays data.
- Do not animate values in a way that suggests measurements are live when they are not.
- Check responsive layouts and accessibility states as part of implementation, not as optional decoration.

## Scope and safe operation

- This skill is text-only. It contains no scripts, hooks, executable instructions, or automated network/download behavior.
- Do not install packages, download assets, fetch fonts, or call external services unless the user explicitly approves that action.
- Do not read, print, copy, or expose credentials, environment secrets, private records, or tokens.
- Installing or consulting this skill does not authorize application changes. Make code changes only when the user asks for implementation.
- For an explicitly requested frontend implementation, keep changes within the requested frontend scope. Do not alter the backend, database, authentication, or stored records unless the user specifically requests it.
- Reuse the project's existing stack and patterns. Avoid adding dependencies for purely decorative effects.
- Never claim to have run a browser, build, or accessibility check unless it was actually run.

## Adaptation and license

Adapted for AquaRestore Intelligence from **Taste Skill** (`design-taste-frontend`) by Leonxlnx. Reviewed upstream revision: [`bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb`](https://github.com/Leonxlnx/taste-skill/tree/bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb). This project-local adaptation is Markdown-only; it does not include upstream scripts, hooks, templates, or assets.

The upstream work is licensed under the MIT License:

> MIT License
>
> Copyright (c) 2026 Leonxlnx
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.
