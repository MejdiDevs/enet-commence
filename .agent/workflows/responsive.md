---
description: Apply responsive design patterns, container queries, and fluid typography. Use this to make components and layouts fully adaptive.
---

# /responsive - Apply Responsive Design Patterns

$ARGUMENTS

---

## Task

This command invokes the `responsive-design` skill to apply modern responsive design techniques to the project's interfaces.

### Steps:

1. **Understand Current State**
   - Identify the components or layouts the user wants to make responsive.
   - Read `@[responsive-design]` to understand the requested patterns.

2. **Analyze Responsiveness Needs**
   - Review the target components.
   - Determine if container queries, fluid typography, CSS Grid, or standard media queries should be used.

3. **Plan Changes**
   - Outline the specific CSS or layout changes to be made.
   - If extensive, present a quick summary of the approach to the user.

4. **Apply Changes**
   - Execute the code modifications.
   - Test across simulated viewports if applicable.

---

## Usage Examples

```
/responsive make the HeroSection fluid and responsive
/responsive use container queries on the MagicBento cards
/responsive implement fluid typography on the LandingPage
```

---

## Caution

- Ensure you prioritize mobile-first approaches where appropriate.
- When applying fluid typography, use standard clamps (`clamp()`).
- Verify backward compatibility if utilizing newer features like container queries heavily.
