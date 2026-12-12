import { CREATIVE_SECTIONS, DOCUMENTATION_SECTIONS } from './creative-navigation.mjs';

// Both profiles share the same section order.
export const SECTION_ORDER = CREATIVE_SECTIONS.map(({ id }) => id);

export function sectionNumber(section: string, documentation = false): string {
  const order = documentation ? DOCUMENTATION_SECTIONS.map(({ id }) => id) : SECTION_ORDER;
  return String(order.indexOf(section) + 1).padStart(2, '0');
}
