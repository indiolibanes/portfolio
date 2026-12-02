import { CREATIVE_SECTIONS } from './creative-navigation.mjs';

// The same editorial order applies to the continuous documentary page.
export const SECTION_ORDER = CREATIVE_SECTIONS.map(({ id }) => id);

export function sectionNumber(section: string): string {
  return String(SECTION_ORDER.indexOf(section) + 1).padStart(2, '0');
}
