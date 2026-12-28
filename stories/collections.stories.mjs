import {
  accordionStory,
  carouselStory,
  carouselBendStory,
  searchStory,
  sweepStory,
  toasterStory,
  toastStackStory,
} from './collections.rk'

export default { title: 'Glass/Collections' }

export const Accordion = { render: accordionStory }
export const Carousel = { render: carouselStory }
export const Search = { render: searchStory }
export const Toaster = { render: toasterStory }
export const PageSweep = { render: sweepStory }

export const CarouselBend = { render: carouselBendStory }
export const ToastStack = { render: () => toastStackStory(false) }
export const ToastStackBottom = { render: () => toastStackStory(true) }
