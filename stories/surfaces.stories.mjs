import {
  badgeStory,
  buttonStory,
  cardStory,
  counterStory,
  layerStory,
  popupStory,
} from './surfaces.rk'

export default { title: 'Glass/Surfaces' }

export const Button = { render: buttonStory }
export const Card = { render: cardStory }
export const Badge = { render: badgeStory }
export const Counter = { render: counterStory }
export const Layer = { render: layerStory }
export const Popup = { render: popupStory }
