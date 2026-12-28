import {
  actionStory,
  checkboxStory,
  confirmStory,
  dateStory,
  inputStory,
  selectStory,
  sliderStory,
  switchStory,
  tabsStory,
  toolbarStory,
} from './controls.rk'

export default { title: 'Glass/Controls' }

export const ActionButton = { render: () => actionStory(false) }
export const FailedAction = { render: () => actionStory(true) }
export const ButtonGroup = { render: toolbarStory }
export const Tabs = { render: tabsStory }
export const RangeSlider = { render: sliderStory }
export const Switch = { render: switchStory }
export const Checkbox = { render: checkboxStory }
export const Select = { render: selectStory }
export const Input = { render: inputStory }
export const DateReel = { render: dateStory }
export const SlideToConfirm = { render: () => confirmStory() }
export const SlideToConfirmStates = { render: () => confirmStory(true) }
