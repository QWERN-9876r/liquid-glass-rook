import {
  accordionStory,
  carouselStory,
  searchStory,
  sweepStory,
  toasterStory,
} from './collections.rk'

export default { title: 'Glass/Collections' }

export const Accordion = { render: accordionStory }
export const Carousel = { render: carouselStory }
export const Search = { render: searchStory }
export const Toaster = { render: toasterStory }
export const PageSweep = { render: sweepStory }
