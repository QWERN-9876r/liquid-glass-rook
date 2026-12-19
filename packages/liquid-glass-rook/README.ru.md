# Liquid Glass для Rook

[English](./README.md)

Элементы управления Liquid Glass UI на компонентах Rook. Пакет использует исходный WebGL2-рендерер, шейдеры и эффект перехода страницы. При отсутствии WebGL2 доступно стекло на CSS. Для форм, клавиатуры, фокуса и модальных окон компоненты опираются на элементы браузера.

## Установка

```sh
npm install liquid-glass-rook
```

Пакет рассчитан на Rook 1.0.1 и более поздние версии 1.x. Для сборки нужен Node 24 или новее. Включите разметку в `package.json` проекта и добавьте плагин `rook()` из `rooklang/vite` в конфигурацию Vite.

Rook 1.0.1 разрешает импорты .rk из пакетов через пути TypeScript. Добавьте эту запись в `tsconfig.json` проекта рядом с существующими путями.

```json
{
  "compilerOptions": {
    "paths": {
      "liquid-glass-rook/index.rk": ["./node_modules/liquid-glass-rook/src/index.rk"]
    }
  }
}
```

Подключите таблицу стилей один раз в точке входа приложения. Цвет тонированных поверхностей задают `--glass-tint` и `--glass-ink`.

```go
import "liquid-glass-rook/styles.css"
import { GlassButton, GlassCard, Switch } from "liquid-glass-rook/index.rk"

comp App() {
    state enabled = false

    return <GlassCard>
        <h2>Уведомления</h2>
        <Switch label="Включить уведомления" bind:checked={enabled} />
        <GlassButton material="tinted" onClick={enabled = false}>Сбросить</GlassButton>
    </GlassCard>
}

document.body.append(<App />)
```

## Каталог компонентов

| Назначение                   | Компоненты                                                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Действия                     | `GlassButton`, `GlassLink`, `GlassActionButton`, `GlassButtonGroup`, `GlassSlideToConfirm`                       |
| Поверхности и обратная связь | `GlassLayer`, `GlassCard`, `GlassBadge`, `GlassCounter`, `GlassToaster`, `GlassToast`                            |
| Элементы форм                | `Checkbox`, `Switch`, `RangeSlider`, `GlassTabs`, `GlassSelect`, `GlassInput`, `GlassDateReel`, `GlassSearch`    |
| Всплывающие панели и списки  | `GlassPopup`, `GlassPopover`, `GlassMenu`, `GlassDropdownMenu`, `GlassDialog`, `GlassAccordion`, `GlassCarousel` |
| Переходы страницы            | `sweepPage`, `sweepFrom`, `warmSweep`, `pullPage`                                                                |

Значения элементов управления поддерживают привязки Rook, например `bind:value` и `bind:checked`. Для асинхронных действий передайте функцию, которая возвращает промис операции. С клавиатуры ползунок подтверждения нужно довести до конца и нажать Enter.

Свойства и композиция следуют модели DOM в Rook. Например, `GlassLink` выводит ссылку, `GlassSelect` оборачивает нативный select, а `GlassDialog` использует нативный dialog. Примеры API каждого компонента есть в Storybook.

## Разработка

Из каталога пакета:

```sh
npm ci
npx playwright install chromium
npm run storybook
npm test
npm run build
```

Команда `npm run storybook:build` записывает статический каталог в `dist/storybook`. Тесты запускаются на этом каталоге и проверяют клавиатуру, формы, асинхронные состояния, отрисовку WebGL и резервный вид на CSS.

Сборка загружает рендерер из ревизии исходного проекта `eb79ea775ff7f099145a2731c4468dc756337fbf` и проверяет файлы перед трансляцией. Чтобы использовать локальную копию этой ревизии, сначала выполните `npm run vendor -- /путь/к/liquid-glass`. Готовый рендерер входит в npm-пакет. При сборке приложения доступ к исходному репозиторию не требуется.

Основано на [Liquid Glass UI Билала Абдуллы Гюршена](https://github.com/bilalgursen/liquid-glass). Код распространяется по [лицензии MIT](./LICENSE).
