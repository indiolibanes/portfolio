// Real quotes only, published with the author's permission.
// The section on /studio/ stays hidden while this list is empty.
export type Testimonial = {
  quote: { pt: string; en: string };
  name: string;
  context: { pt: string; en: string };
};

export const testimonials: Testimonial[] = [];
