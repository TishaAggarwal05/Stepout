/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    // Legacy aliases (kept for backward compatibility)
    text: '#18352D',
    tint: '#F26D5B',

    // Core surfaces
    background: '#F8F5EF',
    foreground: '#18352D',

    // Cards / elevated surfaces
    card: '#FFFDF8',
    cardForeground: '#18352D',

    // Primary action color (buttons, links, active states)
    primary: '#F26D5B',
    primaryForeground: '#FFFDF8',

    // Secondary / less-emphasis interactive surfaces
    secondary: '#E5EFE6',
    secondaryForeground: '#18352D',

    // Muted / subdued elements (dividers, timestamps, placeholders)
    muted: '#EDE8DE',
    mutedForeground: '#6C7B70',

    // Accent highlights (badges, selected items, focus rings)
    accent: '#D7E7D7',
    accentForeground: '#18352D',

    // Destructive actions (delete, error states)
    destructive: '#C64C45',
    destructiveForeground: '#FFFDF8',

    // Borders and input outlines
    border: '#D9E0D6',
    input: '#D9E0D6',
  },

  // Border radius (in px). Sync from the sibling web artifact's --radius
  // CSS variable. This value applies to cards, buttons, inputs, and modals.
  radius: 8,
};

export default colors;
