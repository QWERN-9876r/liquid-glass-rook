# Liquid Glass для Rook

[English](./README.md)

Элементы управления Liquid Glass UI на компонентах Rook. Пакет использует исходный WebGL2-рендерер, шейдеры, контроллеры анимаций и эффект перехода страницы. При отсутствии WebGL2 доступно стекло на CSS. Для форм, клавиатуры, фокуса и модальных окон компоненты опираются на элементы браузера.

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

Значения элементов управления поддерживают привязки Rook, например `bind:value` и `bind:checked`. Для асинхронных действий передайте функцию, которая возвращает промис операции. Для подтверждения с клавиатуры нажмите End или удерживайте пробел либо Enter, чтобы ползунок плавно дошёл до конца.

Свойства и композиция следуют модели DOM в Rook. Например, `GlassLink` выводит ссылку, `GlassSelect` использует стеклянный список и нативный select для отправки значения в форме, а `GlassDialog` использует нативный dialog. Примеры API каждого компонента есть в Storybook.

Передайте `bend` в `GlassCarousel`, чтобы включить исходный шейдер на обоих краях горизонтальной карусели. Слайды доступны и без WebGL2. Нажмите на стопку из нескольких уведомлений, чтобы развернуть список, и выберите **Show less**, чтобы свернуть его. Параметр `expanded` у `GlassToaster` оставляет список раскрытым.

## Разработка

Из каталога пакета:

```sh
npm ci
npx playwright install chromium webkit
npm run storybook
npm test
npm run build
```

Команда `npm run storybook:build` записывает статический каталог в `dist/storybook`. Тесты запускаются на этом каталоге и проверяют клавиатуру, формы, асинхронные состояния, отрисовку WebGL и резервный вид на CSS. Команда `npm test -- --project webkit` проверяет выделение текста при перетаскивании и редактировании в WebKit.

Визуальные тесты сравнивают каждую историю при ширине 375, 768 и 1440 пикселей. Они также проверяют отдельные состояния, например открытый диалог, результаты поиска и завершённое действие. Эталонные PNG хранятся в `tests/visual-reference` отдельно для macOS и Linux. Для сравнения используется закреплённая в Playwright версия Chromium с программным WebGL. Команда `npm test -- --project visual` запускает сравнение скриншотов, а `npm test -- --project interactions` проверяет взаимодействия.

Интерактивные тесты покрывают перетаскивание мышью и касанием, отмену жеста, клавиатуру и фокус, повторное нажатие во время запроса, повтор после отказа, уменьшенное движение и проверку поддержки CSS в менеджере Storybook. В истории **Slide to Confirm States** можно вручную завершить или отклонить запрос.

После намеренных визуальных изменений выполните `npm test -- --project visual --update-snapshots` в той же среде и проверьте изменившиеся PNG. Для эталонов Linux используется образ `mcr.microsoft.com/playwright:v1.61.1-noble`. При расхождении фактический кадр, эталон и разница сохраняются в `dist/test-results`.

Сборка загружает исходники рендерера и анимаций из ревизии исходного проекта `eb79ea775ff7f099145a2731c4468dc756337fbf` и проверяет файлы перед трансляцией. Чтобы использовать локальную копию этой ревизии, сначала выполните `npm run vendor -- /путь/к/liquid-glass`. Готовые модули JavaScript входят в npm-пакет. При сборке приложения доступ к исходному репозиторию не требуется.

Основано на [Liquid Glass UI Билала Абдуллы Гюршена](https://github.com/bilalgursen/liquid-glass). Код распространяется по [лицензии MIT](./LICENSE).
