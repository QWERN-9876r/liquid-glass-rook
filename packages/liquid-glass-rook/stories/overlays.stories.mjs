import { dialogStory, dropdownStory, menuStory, popoverStory } from './overlays.rk'

export default { title: 'Glass/Overlays' }

export const Popover = { render: popoverStory }
export const Menu = { render: menuStory }
export const DropdownMenu = { render: dropdownStory }
export const Dialog = { render: () => dialogStory(false) }
export const AlertDialog = { render: () => dialogStory(true) }
