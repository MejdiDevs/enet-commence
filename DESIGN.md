# UtopiaHire Design System

This document encapsulates the entire design system and visual language of the UtopiaHire platform. It is structured to allow a developer to recreate the exact look, feel, and micro-interactions using standard CSS/SCSS or any other styling solution, completely independent of Tailwind CSS.

## 1. Core Philosophy & Aesthetics
- **Modern & Premium:** High contrast between deep navy and vibrant orange accents.
- **Glassmorphism & Depth:** Heavy use of soft, colorful blurred background blobs combined with crisp, semi-transparent white foreground cards (`backdrop-blur`).
- **Dynamic & Playful:** Elements are rarely static. Cards have slight rotations (`-1deg` or `1.5deg`) that snap to `0deg` on hover. Icons and arrows slide or scale on interaction.
- **Spacious:** Generous padding and margins to let the content breathe.

## 2. Typography

We use two primary typefaces from Google Fonts.

*   **Primary (Body & UI):** `Inter`, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
*   **Headings (H1-H6):** `Space Grotesk`, `Inter`, sans-serif

### Font Weights
*   **Light (300):** Used for large descriptive paragraphs (e.g., hero subtitles, feature descriptions).
*   **Medium (500) / Semibold (600):** Used for UI elements, navigation links, and small labels.
*   **Bold (700):** Used for buttons and key emphasis.
*   **Black (900):** Exclusively used for major section headings, hero titles, and large metric numbers to give a very punchy, modern look.

### Text Styling
*   **Tracking/Letter Spacing:** Tight tracking on large headings to make them feel cohesive.
*   **Line Height:** Very tight line height (0.95 or 1.0) on massive headings; relaxed line heights (1.6+) on body paragraphs.

## 3. Color Palette

### Primary Colors
*   **Navy Blue (Brand Primary):**
    *   Base: `#0A2A6B`
    *   Dark/Hover: `#0a3a8b`
    *   Light/Transparent variants: Used for shadows and glowing backgrounds (e.g., `rgba(10, 42, 107, 0.25)`).
*   **Deep Orange (Brand Accent 1):**
    *   Base: `#d35500`
    *   Dark/Hover: `#b84500`
*   **Vibrant Orange/Yellow (Brand Accent 2):**
    *   Base: `#f9a31a`
    *   Hover: `#e8930a`

### Secondary/Feature Colors
Used specifically for categorizing features (e.g., in the feature cards).
*   **Cyan:** Base `#06b6d4`, Dark `#0891b2`
*   **Green:** Base `#16a34a`
*   **Purple/Other Accents:** Used sparingly for specific icons.

### Neutrals
*   **Background:** Pure White (`#ffffff`) or very light gray (`#f9fafb`).
*   **Text (Dark):** `#0A2A6B` for headings, `#374151` or `#4b5563` for body text.

## 4. Gradients & Background Effects

### Ambient Background Glows
The background is never purely flat. It features large, out-of-focus colored orbs to create depth.
*   **Implementation:** Large absolute positioned circles (e.g., `600px` by `600px`), heavily blurred (e.g., `filter: blur(120px)`), with very low opacity (5% to 10%) of the primary or accent colors.

### Card Gradients
*   **Dark Navy Card:** `linear-gradient(to bottom right, #0A2A6B, #0a3a8b)`
*   **Orange Card:** `linear-gradient(to bottom right, #d35500, #b84500)`
*   **Feature Card Subtlety:** Feature sections use very subtle gradients starting from a 10% opacity color, fading to white. (e.g., `linear-gradient(to bottom right, rgba(211, 85, 0, 0.1), #ffffff, #ffffff)`).

## 5. UI Components & Borders

### Border Radius
The design relies on heavily rounded corners.
*   **Standard Cards/Buttons:** `16px` (1rem) or `24px` (1.5rem).
*   **Pills/Badges:** Fully rounded (`9999px`).

### Shadows
Shadows are tinted with the brand colors rather than standard black/gray, giving a vibrant, glowing feel.
*   **Navy Shadow:** `box-shadow: 0 20px 25px -5px rgba(10, 42, 107, 0.25)`
*   **Orange Shadow:** `box-shadow: 0 20px 25px -5px rgba(211, 85, 0, 0.3)`
*   **Standard UI Shadow:** Soft, large spread gray shadows for white cards (`box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1)`).

### Borders
*   Borders on interactive white cards are usually slightly tinted with the feature's color (e.g., a 2px solid border of `rgba(6, 182, 212, 0.4)` for a cyan feature card).

## 6. Specific Component Specs

### Primary Button
*   **Background:** `#0A2A6B`
*   **Text:** White, Bold (700), standard size or slightly large (`1.125rem`).
*   **Padding:** Thick padding (e.g., `1.25rem` top/bottom, `2.5rem` left/right).
*   **Border Radius:** `16px`.
*   **Shadow:** Tinted Navy shadow.
*   **Hover State:** Background darkens to `#0a3a8b`, cursor changes, and if there is an arrow icon inside, it translates `4px` to the right.

### Outline/Secondary Button
*   **Background:** Transparent.
*   **Border:** `2px solid #0A2A6B`.
*   **Text:** `#0A2A6B`, Bold.
*   **Border Radius:** `16px`.
*   **Hover State:** Background fills with `#0A2A6B`, text turns White.

### Navigation Bar
*   **Positioning:** Fixed at the top, slightly inset from the edges (e.g., `top: 1rem`, `width: calc(100% - 2rem)`).
*   **Styling:** White background at 80% opacity, `backdrop-filter: blur(24px)`, thin light gray border, `16px` border radius, standard drop shadow.
*   **Links:** Text color `#0A2A6B`, font weight 500. Hover state gets a light gray background pill. Active state gets `#d35500` text color with a light orange background pill, and a small absolute positioned orange dash at the bottom.

## 7. Animations & Micro-Interactions

*   **Tilted Cards:** Many static display cards (like stat cards) have a default rotation (`transform: rotate(-1deg)` or `rotate(1.5deg)`). On hover, they transition smoothly to `rotate(0deg)` while increasing shadow depth.
*   **Icon Containers:** Icons are usually placed inside square or slightly rectangular boxes with large border radiuses (`16px`). These boxes often have a tinted translucent background (e.g., 10% opacity of the icon color) and act as visual anchors.
*   **Underline Swoosh:** The main hero text features an SVG underline that looks hand-drawn, placed absolutely under the emphasized word.

## 8. Icons
*   The system uses FontAwesome (Solid). Icons play a major role in breaking up text and drawing attention to key metrics or features.
