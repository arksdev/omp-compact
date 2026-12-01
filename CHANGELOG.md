# История изменений omp-compact

Простыми словами — что менялось для человека, который работает в OMP с этим плагином.

---
## Не выпущено / Unreleased

### Добавлено

- Новая настройка `Open running call`: самый новый вызов показывает полную карточку OMP, пока агент работает, и сворачивается в строку, когда начинается следующий. По умолчанию выключена.
- Новая настройка `Disable in Tern`: в Tern плагин ничего не рисует, и вызовы сворачивает сам Tern, а в обычном терминале плагин работает как прежде. По умолчанию выключена.

---

### Added

- New `Open running call` setting: the newest call shows OMP's full card while the agent works and folds to its row when the next call starts. Off by default.
- New `Disable in Tern` setting: in Tern the plugin draws nothing and Tern folds the calls itself, while a plain terminal keeps the plugin as before. Off by default.

---
## 3.0.2 — 29 ноября 2026

### Изменено

- Уведомления о подмешанных правилах (`Injecting rule: <имя> · <описание>`) теперь рисуются одной жёлтой строкой на правило без фона карточки и с обрезкой по ширине терминала, как обычные строки инструментов. При отключении плагина или раскрытии по `Ctrl+O` возвращается полная карточка OMP.
- Для живого OMP 19.3.0 добавлен терминальный role painter (`section|omp.notice.ttsr`) на время обхода presenter API в OMP ([can1357/oh-my-pi#20994](https://github.com/can1357/oh-my-pi/issues/20994)).

---

### Changed

- Injected rule notices (`Injecting rule: <name> · <description>`) now render as one yellow line per rule without a card background, truncated to terminal width like tool rows. Disabling the plugin or expanding with `Ctrl+O` restores OMP's full card.
- Added a terminal role painter override (`section|omp.notice.ttsr`) for live OMP 19.3.0 while `ttsr_triggered` bypasses `TranscriptPresenter` ([can1357/oh-my-pi#20994](https://github.com/can1357/oh-my-pi/issues/20994)).

---
## 3.0.1 — 29 ноября 2026

### Изменено

- Обновлена поддерживаемая и тестируемая версия OMP до `>= 19.3.0`.
- Сочетание по умолчанию для переключения вида перенесено с `alt+c` на `alt+x` (в OMP 19.3.0 клавиша `alt+c` занята копированием выделения в транскрипте); уже сохранённые пользовательские настройки не перезаписываются.
- Диалог `/compact-settings` адаптирован под новые события `<prefs>` в OMP 19.3.0.

### Исправлено

- Восстановлены цвета темы и SGR-атрибуты в компактных строках (`TspSpan`) в OMP 19.2–19.3 (#36).
- Поддержаны длинные `toolCallId` провайдера (вплоть до 1 МиБ, включая `thoughtSignature` от Gemini), чтобы вызовы не выпадали из сворачивания и скрытия.
- Исправлена проверка `isPathInsideRoot` для путей Windows (буквы дисков и UNC), ранее блокировавшая `OMP_COMPACT_CONFIG`, `PI_CONFIG_DIR` и аудит перезаписи файлов на Windows (#38).
- Раскрытие скрытых вызовов по щелчку на строке статистики теперь сохраняет Git-строки в режимах `live` и `clear` без дублирования сводки коммитов; вставка запроса в поиск `/compact-settings` синхронизирует активную вкладку и выбранный пункт; длина одной Git-строки строго держит предел.

---

### Changed

- Updated the supported and pinned OMP version to `>= 19.3.0`.
- Changed the default display-cycle shortcut from `alt+c` to `alt+x` (OMP 19.3.0 bound `alt+c` to `app.transcript.copySelection`); existing saved configs are left untouched.
- Updated `/compact-settings` event handling for OMP 19.3.0 `<prefs>` change events.

### Fixed

- Restored theme colors and SGR attributes in compact `TspSpan` rows on OMP 19.2–19.3 (#36).
- Accepted provider `toolCallId` values up to 1 MiB (such as long Gemini `thoughtSignature` tokens) so calls stay folded and hidden properly.
- Fixed Windows drive-letter and UNC path containment in `isPathInsideRoot` so `OMP_COMPACT_CONFIG`, `PI_CONFIG_DIR`, and overwrite pre-image capture work on Windows (#38).
- Clicking the stats row to reveal hidden calls now preserves Git rows in `live` and `clear` without duplicating commit summaries; pasting a search query in `/compact-settings` syncs the active section and selection; Git `oneLine` stays strictly within its character cap.

---
## 3.0.0 — 25 ноября 2026

### Ломающие изменения

- Требуется OMP 19.2.0 или новее (`engines.omp >= 19.2.0`).
- Плагин переведён на реактивный `@oh-my-pi/pi-tui` из OMP 19.2.0: диалог `/compact-settings` построен на встроенном виджете `<prefs>`, строка статистики в Tern рендерится через `UiNode` (`canvas`/`col`), ширина и обрезка строк перенесены на `@oh-my-pi/pi-tui/text/width`, а конвертация ANSI в spans использует `ansiSpans`.
- Канонический порядок модификаторов горячих клавиш приведён к формату OMP 19.2.0 (`ctrl > alt > shift > super`, например `alt+shift+q`).

### Исправлено

- Зависание audit barrier при завершении хода больше не оставляет прогон в активном состоянии: `ledger.finalizeRun` вызывается по таймауту, а конкурентные обновления настроек вычисляют diff внутри очереди записи.
- Исправлена обработка `session_start` и `session_switch` при асинхронном ожидании `modePolicy.ready` (счётчик поколений сессии), очистка и перезагрузка истории при `session_compact` и `session_switch`, а также изоляция вызовов между прогонами при повторном использовании `toolCallId`.
- Поддержаны сообщения `async-notify` и встроенные инструменты `debug` и `security_scan`; валидированы устаревшие/некорректные записи `git` и мутаций, улучшено усечение длинных строк и форматирование `todo`.

---

### Breaking

- Requires OMP 19.2.0 or later (`engines.omp >= 19.2.0`).
- Migrated the plugin to OMP 19.2.0's reactive `@oh-my-pi/pi-tui`: `/compact-settings` uses the built-in `<prefs>` widget, Tern stats rows render via `UiNode` (`canvas`/`col`), width/wrapping helpers use `@oh-my-pi/pi-tui/text/width`, and ANSI-to-spans conversion uses `ansiSpans`.
- Updated shortcut modifier canonicalization order to match OMP 19.2.0 (`ctrl > alt > shift > super`, e.g. `alt+shift+q`).

### Fixed

- Audit barrier timeouts no longer leave runs stuck in the working state: `ledger.finalizeRun` runs on timeout, and concurrent settings updates compute diffs inside the write queue.
- Guarded `session_start` and `session_switch` across async `modePolicy.ready` awaits with a session generation counter, cleared pending stats on compaction/history reloads, and isolated repeated `toolCallId` calls across runs.
- Added presentation support for `async-notify` messages and the built-in `debug` and `security_scan` tools; hardened legacy `git` and mutation message renderers, line truncation, and `todo` description formatting.

---
## 2.5.5 — 24 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 19.1.1. Поддержка OMP 18.18.9 и выше сохранена.

---

### Changed

- Updated the supported OMP version to 19.1.1. Support for OMP 18.18.9 and later is preserved.

---
## 2.5.4 — 22 ноября 2026

### Исправлено

- На OMP 19.1.0 и новее плагин больше не предупреждает, что «xd:// device rows» выключены (в OMP 19.1.0 устройства `xd://` заменены командами инструментов в bash).

### Изменено

- Подтверждена совместимость со свежим релизом OMP 19.1.0. Поддержка OMP 18.18.9 и выше сохранена.

---

### Fixed

- On OMP 19.1.0 and later the plugin no longer warns that "xd:// device rows" are off (OMP 19.1.0 replaced `xd://` devices with tool commands in bash).

### Changed

- Confirmed compatibility with OMP 19.1.0. Support for OMP 18.18.9 and later is preserved.
---
## 2.5.3 — 20 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 19.0.1. Поддержка OMP 18.18.9 и выше сохранена.

---

### Changed

- Updated the supported OMP version to 19.0.1. Support for OMP 18.18.9 and later is preserved.

---
## 2.5.2 — 18 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.22.2. Поддержка OMP 18.18.9 и выше сохранена.

### Исправлено

- Подсказка следующего промпта в OMP снова появляется после хода: строка статистики больше не сбрасывает её. Нужен OMP с `excludeFromContext` для сообщений расширений ([can1357/oh-my-pi#19550](https://github.com/can1357/oh-my-pi/pull/19550)); на старых версиях всё работает как раньше.

Спасибо @materemias за #31.

---

### Changed

- Updated the supported OMP version to 18.22.2. Support for OMP 18.18.9 and later is preserved.

### Fixed

- OMP's next-prompt suggestion appears again after a turn: the stats row no longer drops it. Requires OMP with `excludeFromContext` for extension messages ([can1357/oh-my-pi#19550](https://github.com/can1357/oh-my-pi/pull/19550)); older versions continue working as before.

Thanks to @materemias for #31.

---
## 2.5.1 — 17 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.22.0. Поддержка OMP 18.18.9 и выше сохранена.

### Исправлено

- В обычном терминале (не в Tern) новый вызов `wait` или `todo` больше не сворачивает предыдущую карточку во время работы: OMP для этого стирал и заново выводил всю прокрутку, и в терминалах, которые сохраняют историю, транскрипт повторялся несколько раз. Карточки сворачиваются вместе с прогоном, когда приходит ответ. В Tern по-прежнему открыта только самая новая.

Спасибо @materemias за #30.

---

### Changed

- Updated the supported OMP version to 18.22.0. Support for OMP 18.18.9 and later is preserved.

### Fixed

- In a plain terminal (not Tern), a new `wait` or `todo` call no longer folds the previous card while the agent works: OMP erased and replayed the whole scrollback to do it, and terminals that keep their history showed the transcript several times. The cards fold with the run when the answer arrives. Tern still keeps only the newest one open.

Thanks to @materemias for #30.

---
## 2.5.0 — 15 ноября 2026

### Добавлено

- Настройка `stats.style` (в `/compact-settings` — `Tern style`) выбирает, как Tern рисует строку статистики: `rows`, `text`, `chips`, `rule` или `icons`. Когда включены и `Fresh input`, и `Cached tokens`, новые виды показывают итог промпта, а его разбивку на свежие, кэшированные и записанные в кэш токены — во всплывающей карточке при наведении. По умолчанию стоит `rows`, и строка выглядит как раньше. В обычном терминале строка не меняется, а пункта `Tern style` в меню нет.

### Изменено

- Обновлена поддерживаемая версия OMP до 18.20.2. Поддержка OMP 18.18.9 и выше сохранена.

### Исправлено

- Восстановленная история больше не показывает весь лог вызовов у прогона, который `/tree` или `/branch` оставили на середине: прогон продолжился, и обычно ответил, в другой ветке. В текущей ветке у него не было ответа, поэтому он рисовался как прерванный; теперь `live` и `clear` сворачивают его как прогон с ответом. Прогон, который действительно остановился без ответа, сохраняет весь лог.

Спасибо @materemias за #28 и @kohanyirobert за #29.

---

### Added

- The `stats.style` setting (`Tern style` in `/compact-settings`) picks how Tern draws the stats row: `rows`, `text`, `chips`, `rule` or `icons`. With `Fresh input` and `Cached tokens` both on, the new styles show the prompt total, and a hover card over it shows the fresh, cached and written split. The default, `rows`, keeps the row as it is today. A plain terminal draws the same row as before, and its menu has no `Tern style` row.

### Changed

- Updated the supported OMP version to 18.20.2. Support for OMP 18.18.9 and later is preserved.

### Fixed

- Restored history no longer shows the whole call log of a run that `/tree` or `/branch` left mid-way: the run went on, and usually answered, on the other branch. On the current branch it had no answer, so it was drawn like an interrupted run; `live` and `clear` now fold it like an answered one. A run that really stopped unanswered keeps its whole log.

Thanks to @materemias for #28 and @kohanyirobert for #29.
---
## 2.4.1 — 14 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.20.0. Поддержка OMP 18.18.9 и выше сохранена.

---

### Changed

- Updated the supported OMP version to 18.20.0. Support for OMP 18.18.9 and later is preserved.

---
## 2.4.0 — 12 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.19.0. Поддержка OMP 18.18.9 и выше сохранена.
- Нужен OMP 18.18.9 или новее. С этой версии OMP экспортирует из корня пакета все helpers, которыми пользуется плагин, и плагин больше не импортирует их из внутренних путей OMP, которые меняются между версиями.
- Если новая версия OMP переименует или уберёт один из этих helpers, плагин всё равно загружается. Отключается только функция, которой нужен этот helper (например, `/compact-settings` или цвет в compact rows), и при старте сессии одно предупреждение перечисляет, что отключено.

Спасибо @materemias за #26 и #27.

---

### Changed

- Updated the supported OMP version to 18.19.0. Support for OMP 18.18.9 and later is preserved.
- Requires OMP 18.18.9 or later. From that release OMP exports every helper the plugin uses from its package root, so the plugin no longer imports them from internal OMP paths that change between releases.
- When an omp release renames or drops one of those helpers, the plugin still loads. Only the feature that needs the helper turns off (for example `/compact-settings`, or colour in compact rows), and one warning at session start lists what is off.

Thanks to @materemias for #26 and #27.

---
## 2.3.0 — 10 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.18.6. Поддержка OMP 18.17.0 и выше сохранена.

### Добавлено

- Карточка skill-промпта (`/skill:…`) в режимах `compact` и `live` остаётся открытой, пока работает её прогон, и сворачивается в одну строку, когда прогон заканчивается. В `clear` и в восстановленной истории это по-прежнему одна строка.

### Исправлено

- Восстановленная история (resume, `/tree`, `/branch`) больше не показывает весь лог вызовов у прогона, в который во время работы было отправлено steering-сообщение. Такое сообщение раньше считалось началом нового прогона, и часть до него оставалась без ответа; теперь оно, как и вживую, остаётся внутри своего прогона, и `live` и `clear` снова скрывают временные строки.

Спасибо @materemias за #24 и #25.

---

### Changed

- Updated the supported OMP version to 18.18.6. Support for OMP 18.17.0 and later is preserved.

### Added

- A skill prompt's card (`/skill:…`) stays open in `compact` and `live` while its run works and folds into one row when the run ends. In `clear` and in restored history it is still one row.

### Fixed

- Restored history (resume, `/tree`, `/branch`) no longer shows the whole call log of a run that received a steering message while it worked. The walk took that message for a new run, so the part before it had no answer; it now stays inside its run, as it does live, and `live` and `clear` hide the temporary rows again.

Thanks to @materemias for #24 and #25.

---
## 2.2.1 — 9 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.18.3. Поддержка OMP 18.17.0 и выше сохранена.
- В реестре презентации инструментов добавлена поддержка схемы нового инструмента `ask` из OMP 18.18.3 (`html`, `answers`).

---

### Changed

- Updated the supported OMP version to 18.18.3. Support for OMP 18.17.0 and later is preserved.
- Added support for OMP 18.18.3 HTML `<form>` schema (`html`, `answers`) in the `ask` tool presentation rules.

---
## 2.2.0 — 9 ноября 2026

### Изменено

- `/compact-settings` построено на собственном списке настроек OMP: разделы, поиск набором текста и выделение изменённых значений, как в `/settings`. Каждое изменение сохраняется сразу, клавиш `s` и `c` больше нет; `Esc` закрывает меню (сначала очищает поиск), и одно уведомление подтверждает сохранение. Как и `/settings`, меню открывается на весь экран.
- В Tern `/compact-settings` открывается как родная страница настроек, как `/settings` в OMP: боковая панель постоянной высоты рядом с транскриптом, по странице на раздел, переключатели, сегментный выбор и текстовое поле для сочетания клавиш вместо плотного списка.

### Добавлено

- В `/compact-settings` появился раздел `Tool cards`: для каждого инструмента, включая инструменты расширений, MCP и устройства `xd://`, можно выбрать `rows`, `newest` (самая новая карточка открыта, пока агент работает) или `open` (полная карточка всегда). В JSON это поле `tools`.

Спасибо @materemias за #22.

---

### Changed

- `/compact-settings` is built on OMP's own settings list: sections, type-to-search and changed values highlighted, as in `/settings`. Each change is saved at once and the `s` and `c` keys are gone; `Esc` closes the menu (clearing a search first), and one notice confirms the save. Like `/settings`, the menu opens fullscreen.
- In Tern, `/compact-settings` opens as a native settings page, like OMP's `/settings`: a fixed-height side sheet beside the transcript, one page per section, switches, segmented choices and a text field for the shortcut instead of a dense list.

### Added

- `/compact-settings` has a `Tool cards` section: for each tool, extension, MCP tools and `xd://` devices included, pick `rows`, `newest` (the newest card stays open while the agent works) or `open` (always the full card). The JSON field is `tools`.

Thanks to @materemias for #22.

---

## 2.1.0 — 7 ноября 2026

### Изменено

- `wait` и `todo`: самый новый вызов сохраняет полную карточку OMP, пока агент работает, а более старые становятся строками.
- Строки `wait` и `todo` показывают intent модели, итог задач и прогресс списка (`wait: Waiting for jobs · 2 jobs settled`, `todo: done Task two · 1/2`) вместо сырых аргументов вроде `i: …` и `op: start`.
- Строка `task` называет агентов, в том числе у вызова с одной задачей, и остаётся после ответа.

Спасибо @materemias за #21.

---

### Changed

- `wait` and `todo`: the newest call keeps OMP's full card while the agent works, and older calls become rows.
- `wait` and `todo` rows show the model's intent, how the jobs ended and the list's progress (`wait: Waiting for jobs · 2 jobs settled`, `todo: done Task two · 1/2`) instead of raw arguments such as `i: …` and `op: start`.
- A `task` row names its agents, single-task calls included, and stays after the answer.

Thanks to @materemias for #21.

---

## 2.0.1 — 7 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.18.0. Поддержка OMP 18.17.0 и выше сохранена.
- Предупреждение о выключенной настройке `Extension Transcript Presenters` теперь показывается сразу на старте сессии и при открытии `/compact-settings`.

---

### Changed

- Updated the supported OMP version to 18.18.0. Support for OMP 18.17.0 and later is preserved.
- The warning for disabled `Extension Transcript Presenters` now appears immediately on session start and when opening `/compact-settings`.

---
## 2.0.0 — 6 ноября 2026

### Ломающие изменения

- Нужен OMP 18.17 или новее. Плагин рисует через публичный transcript presenter OMP (`pi.registerTranscriptPresenter`) и больше не патчит внутренние классы TUI.
- Включите в OMP `/settings → Tools → Extensions → Extension Transcript Presenters`. Пока эта настройка выключена (так по умолчанию), вызовы инструментов и сообщения рисуются штатными карточками OMP, остаётся только строка статистики. Сам плагин настройку не трогает и один раз предупреждает, если она выключена.
- Удалён auto-shake вместе с переменной `OMP_COMPACT_SHAKE` и пунктами меню `Auto-shake` и `Shake threshold`.
- Удалены переключатели `Thinking blocks` и `Recap summary`: эти настройки OMP меняются в его собственном `/settings`. Группы `autoShake` и `host` в старом config загружаются без ошибок и сохраняются как есть.
- Удалена переменная `OMP_COMPACT_TRACE`.

### Изменено

- Записи статистики старых сессий (`custom`) больше не рисуют строку.
- Строка статистики стоит под ответом и появляется, когда сессия освободилась. В контекст модели она не попадает, а советники, которые читают сообщения сессии напрямую, видят только метку `[omp-compact turn stats]` без цифр.
- Инструмент, для которого у плагина нет правила, получает однострочную сводку самого OMP вместо полной карточки.
- Развёрнутый блок (`Ctrl+O` или переключатель в Tern) всегда показывает полную карточку OMP, в том числе скрытые вызовы и `browser`, `computer`, `resolve`, `reject`, которые раньше оставались компактными.
- В Tern компактная строка не повторяет заголовок карточки (`Read  read src.txt`), а полную карточку открывает переключатель OMP.
- Заметки советника, TTSR, todo reminder, skill, late diagnostics и запуски `!`/`$` читаются из данных блока, а не из нарисованной карточки.

Спасибо @materemias за переход на presenter API.

---

### Breaking

- Requires OMP 18.17 or later. The plugin draws through OMP's public transcript presenter (`pi.registerTranscriptPresenter`) and no longer patches OMP's internal TUI classes.
- Turn on `/settings → Tools → Extensions → Extension Transcript Presenters` in OMP. While it is off, which is the default, tool calls and messages keep OMP's own cards and only the stats row remains. The plugin never changes the setting itself and warns once when it is off.
- Removed auto-shake, its `OMP_COMPACT_SHAKE` variable and the `Auto-shake` and `Shake threshold` menu rows.
- Removed the `Thinking blocks` and `Recap summary` switches: change those OMP settings in OMP's own `/settings`. The `autoShake` and `host` groups in an old config load without errors and are kept as they are.
- Removed the `OMP_COMPACT_TRACE` variable.

### Changed

- Stats entries of old sessions (`custom`) no longer draw a row.
- The stats row sits under the answer and appears once the session is idle. It stays out of the model's context, and advisors, which read session messages directly, see only the marker `[omp-compact turn stats]` without numbers.
- A tool the plugin has no rule for gets OMP's own one-line summary instead of the full card.
- An expanded block (`Ctrl+O` or its toggle in Tern) always shows OMP's full card, including hidden calls and `browser`, `computer`, `resolve`, `reject`, which used to stay compact.
- In Tern a compact row no longer repeats its card's title (`Read  read src.txt`), and OMP's toggle opens the full card.
- Advisor notes, TTSR, todo reminders, skills, late diagnostics and `!`/`$` runs are read from the block's data instead of the drawn card.

Thanks to @materemias for the move to the presenter API.

---

## 1.4.21 — 6 ноября 2026

### Исправлено

- Плагин снова загружается на OMP 18.17.0: `unwrapHashlineHeaderPath` переехал из `tools/plan-mode-guard` в корневой экспорт пакета.
- Компактные строки в Tern продолжают работать на OMP 18.17.0: контекст кадра передаётся в нативный `nativeBlocks`.

### Изменено

- Обновлена поддерживаемая версия OMP до 18.17.0. Поддержка OMP 18.0.1 и выше сохранена.

Спасибо @rstacruz за #19 и @clspeter за #18.

---

### Fixed

- The plugin loads again on OMP 18.17.0: `unwrapHashlineHeaderPath` moved from `tools/plan-mode-guard` to the package root export.
- Compact rows in Tern keep working on OMP 18.17.0: the frame's describe context is forwarded to the native `nativeBlocks`.

### Changed

- Updated the supported OMP version to 18.17.0. Support for OMP 18.0.1 and later is preserved.

Thanks to @rstacruz for #19 and @clspeter for #18.

---
## 1.4.20 — 4 ноября 2026

### Добавлено

- Поддержка Tern Surface Protocol (TSP) в эмуляторе Tern (OMP 18.4.4+): компактные строки инструментов теперь отображаются через семантический метод `describe(cx)` вместо штатных карточек.
- Клик по компактной строке в Tern открывает полную карточку инструмента, повторный клик возвращает компактный вид.
- Клик по строке статистики скрытых вызовов в Tern раскрывает скрытые вызовы инструментов завершённого рана.

Спасибо @materemias за реализацию поддержки Tern Surface Protocol в #17.

---

### Added

- Support for the Tern Surface Protocol (TSP) inside the Tern terminal (OMP 18.4.4+): compact tool rows are now rendered via semantic `describe(cx)` instead of native stock cards.
- Clicking a compact row in Tern reveals the full stock tool card, clicking it again compacts it back.
- Clicking the stats row of a completed run in Tern toggles the view of routine tool calls hidden by the run.

Thanks to @materemias for contributing Tern Surface Protocol support in #17.

---

## 1.4.19 — 4 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.16.0. Поддержка OMP 18.0.1 и выше сохранена.
- Сочетание клавиш `Alt+I` (отправка ответа `/btw` в основную сессию в OMP 18.16.0) зарезервировано в цикле переключения отображения.

---

### Changed

- Updated the supported OMP version to 18.16.0. Support for OMP 18.0.1 and later is preserved.
- Reserved the `Alt+I` shortcut (host `app.btw.inject` introduced in OMP 18.16.0) against display cycle conflicts.

---

## 1.4.18 — 1 ноября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.14.2. Поддержка OMP 18.0.1 и выше сохранена.

---

### Changed

- Updated the supported OMP version to 18.14.2. Support for OMP 18.0.1 and later is preserved.

---

## 1.4.17 — 30 октября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.14.0. Поддержка OMP 18.0.1 и выше сохранена.
- Добавлена поддержка схемы `out://` (протокол промежуточных ответов агента OMP 18.14.0).
- Сочетания клавиш `Alt+K`, `Alt+Shift+K` (закрепление сессий) и `Alt+O` (выбор ссылок расширений) зарезервированы в цикле переключения отображения.

---

### Changed

- Updated the supported OMP version to 18.14.0. Support for OMP 18.0.1 and later is preserved.
- Added support for the `out://` scheme (OMP 18.14.0 interim reply protocol).
- Reserved `Alt+K`, `Alt+Shift+K` (session pin/unpin) and `Alt+O` (extension links hint) shortcuts in the display cycle.

---

## 1.4.16 — 29 октября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.13.3. Поддержка OMP 18.0.1 и выше сохранена.

---

### Changed

- Updated the supported OMP version to 18.13.3. Support for OMP 18.0.1 and later is preserved.

---

## 1.4.15 — 28 октября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.13.2. Поддержка OMP 18.0.1 и выше сохранена.

---

### Changed

- Updated the supported OMP version to 18.13.2. Support for OMP 18.0.1 and later is preserved.

---

## 1.4.14 — 27 октября 2026

### Исправлено

- Исправлено схлопывание текста ответов в аварийный режим одной строки: завершённые вызовы инструментов теперь сбрасываются в историю прямо во время длинных составных ответов модели, не блокируя прокрутку до конца рана.

---

### Fixed

- Fixed assistant replies collapsing into emergency one-row layout: completed tool calls are now settled into history mid-run during multi-step model responses, preventing the scroll frontier from being pinned until the run ends.

---

## 1.4.13 — 27 октября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.13.1. 
- Сочетание клавиш `Alt+G` (открытие `local://` во внешнем редакторе в OMP 18.13.1) зарезервировано как занятое системой и и не может быть выбрано в цикле переключения режимов плагина.

---

### Changed

- Updated the supported OMP version to 18.13.1.
- Reserved the Alt+G shortcut (opening local:// in an external editor in OMP 18.13.1) as system-occupied, preventing it from being selected in the plugin's mode-switching cycle.
---

## 1.4.12 — 19 октября 2026

### Изменено

- Обновлена проверяемая версия OMP до 18.12.6. Поддержка OMP 18.0.1 и выше сохранена.

---

### Исправлено

- Схема `mr://` признана полнокарточным чтением (новый роутер 18.12.6); проба начального состояния развёрнутости карточки навыка теперь обходит вложенные секции describe.

---

### Changed

- Updated the verified OMP version to 18.12.6. Support for OMP 18.0.1 and later is unchanged.

---

### Fixed

- The `mr://` scheme joins full-card reads (new 18.12.6 router); the skill-card initial expansion probe now walks nested describe sections.

---

## 1.4.11 — 19 октября 2026

### Изменено

- Обновлена проверяемая версия OMP до 18.12.2. Поддержка OMP 18.0.1 и выше сохранена.

---

### Changed

- Updated the verified OMP version to 18.12.2. Support for OMP 18.0.1 and later is unchanged.

---

## 1.4.10 — 16 октября 2026

### Изменено

- Обновлена проверяемая версия OMP до 18.11.1. Поддержка OMP 18.0.1 и выше сохранена.

---

### Changed

- Updated the verified OMP version to 18.11.1. Support for OMP 18.0.1 and later is unchanged.

---

## 1.4.9 — 12 октября 2026

### Изменено

- Обновлена проверяемая версия OMP до 18.10.3. Поддержка OMP 18.0.1 и выше сохранена.

### Исправлено

- При частичном переносе завершённого хода в scrollback больше не пропадают последние компактные строки и статистика. Современный OMP сам размещает остаток блока на экране; fallback для ранних версий сохранён.
- Переключение режима нельзя назначить на `Alt+H`, занятый новой командой OMP для скрытия диалога `ask`.

---

### Changed

- Updated the verified OMP version to 18.10.3. Support for OMP 18.0.1 and later is unchanged.

### Fixed

- Preserved the final compact rows and stats when part of a completed turn moves to scrollback. Modern OMP now owns the remaining block's viewport; older hosts retain the legacy fallback.
- Prevented display-mode shortcuts from using `Alt+H`, now reserved by OMP for hiding the `ask` dialog.

---

## 1.4.8 — 11 октября 2026

### Изменено

- Обновлена проверяемая версия OMP до 18.9.1. Добавлена поддержка распознавания карточек советника с методом `releaseRenderCaches`. Поддержка OMP 18.0.1 и выше сохранена.

### Исправлено

- В `/compact-settings` стрелки снова работают при включённых Num Lock или Caps Lock. Исправлена регрессия после #2: состояния блокировки больше не считаются модификаторами. Комбинации с Shift, Alt, Ctrl и события отпускания клавиш по-прежнему игнорируются.
- Auto-shake больше не запускается после ошибки сохранения write/edit/Git evidence, даже если ошибка произошла до завершения ответа. Следующий run может снова выполнить shake после успешного сохранения.
- Отложенный drain предыдущего ответа больше не запускает shake внутри следующего run и не расходует его единственный разрешённый shake.
- Quiet commit больше не получает чужой hash из отфильтрованного `git log`, другого revision или другого репозитория. Hash подтверждается только по HEAD в том же контексте Git.
- Цепочки Git через `;` или неэкранированный перевод строки остаются обычными Bash-вызовами: общий exit code больше не выдаётся за успех каждой команды. Цепочки через `&&` и многострочные сообщения коммитов поддерживаются по-прежнему.
- В `clear` сводка созданных коммитов остаётся видимой после прерывания или ошибки run, когда включён `Retain Git rows`; остальные диагностические строки остаются скрытыми.
- Отложенное write-evidence связано с исходной assistant-entry и восстанавливается в её ветви, даже если carrier опубликован после перехода по дереву или начала следующего run. Повторный `toolCallId` в другой ветви не получает чужие счётчики.
- Пересекающиеся `write` одного canonical target, включая symlink aliases, больше не создают ложный exact diff. Native записи выполняются как прежде, но неоднозначные счётчики отбрасываются и блокируют auto-shake затронутого run; последующая непересекающаяся запись снова может дать exact evidence.
- Быстрые нажатия `alt+c` больше не теряют шаги: чтение текущего состояния и вычисление следующего шага выполняются в той же save-очереди, что и запись настроек.
- Уже раскрытые skill/diagnostics карточки сохраняют native body при подключении плагина; перерисовка истории не подменяет снимки путей старых run настройками нового run.
- Создание и удаление пустого файла сохраняются как изменение существования с нулевыми line-counts; перезапись существующего пустого файла остаётся no-op.
- Отменённый session switch больше не разбирает текущий transcript и audit. Teardown выполняется после подтверждённого перехода; pending shake отменяется уже на proposal, а старое write-evidence не попадает в заменённый session journal.
- Config проверяется до чтения содержимого: oversized и non-regular files не блокируют startup/load/save и не заменяются при сохранении. Для допустимого файла чтение ограничено размером плюс один байт.
- В очень узком терминале mutation-counts больше не обрезаются справа: когда title и stats не помещаются вместе, полные счётчики переносятся на отдельные строки, включая legacy carriers.
- Некорректный object-valued config version больше не вызывает coercion error; запоздалый load не откатывает более новый settings snapshot. Host YAML pre-image ограничен до чтения и отклоняет FIFO/non-regular без сохранения поверх них.
- Повторный tool ID принадлежит своему ledger: старые read-группы не возвращаются в native-виде, а replay и provisional migration не заимствуют чужие результаты и счётчики.
- Локальное native раскрытие advisor и начальный per-card override сохраняют полный текст независимо от global Ctrl+O; resize не возвращает компактное представление раскрытой карточки.
- Shell continuation внутри слова больше не разрывает Git subcommand и сохраняет подтверждённый commit/hash.
- Native edit create/upsert использует реальный before/after delta вместо all-add diff: no-op исчезает, overwrite учитывает удалённые строки, непроверенный before не даёт exact counts. Write/edit contention использует общий lifecycle guard.
- HUB больше не принимает prototype keys за launch operations. Default shortcut keyset кэшируется, а короткий Unicode prefix не копирует весь большой input.

---

### Changed

- Updated the verified OMP version to 18.9.1. Added recognition for advisor cards with `releaseRenderCaches`. Support for OMP 18.0.1 and later is unchanged.

### Fixed

- Restored `/compact-settings` arrow navigation with Num Lock or Caps Lock enabled. Fixed a regression after #2 by accepting lock-state bits without accepting held modifiers or key-release events.
- Auto-shake no longer runs after write/edit/Git evidence persistence fails, including failures settled before the answer ends. A later run can shake after successful persistence.
- A delayed prior-answer drain no longer shakes during the next run or consumes that run's once-per-run shake.
- Quiet commits no longer borrow hashes from filtered logs, other revisions, or other repositories. Only a HEAD log in the same Git context can confirm the hash.
- Git chains separated by `;` or unescaped newlines remain ordinary Bash calls: their final exit code no longer certifies every invocation. `&&` chains and multiline commit messages remain supported.
- In `clear`, the created-commit summary survives an aborted or failed run when `Retain Git rows` is enabled; routine diagnostics stay hidden.
- Delayed write evidence is scoped to its source assistant entry and replays in that branch even when published after navigation or a later run. Reused tool ids in another branch cannot borrow its counts.
- Overlapping writes to one canonical target, including symlink aliases, no longer produce false exact diffs. Native writes are unchanged; ambiguous counts are dropped and block that run's auto-shake, while later uncontended writes recover exact evidence.
- Rapid `alt+c` presses no longer lose steps: current-state reads and next-state computation share the settings-save queue.
- Previously expanded skill/diagnostics cards preserve their native bodies when patched. History redraws retain each run's own display-path snapshot.
- Empty-file creation and deletion retain zero-line existence evidence; overwriting an existing empty file remains a no-op.
- A vetoed session switch no longer tears down the current transcript or audit. Teardown waits for commit, pending shake is cancelled at proposal, and old write evidence cannot publish into a replaced session journal.
- Config is checked before content reads: oversized and non-regular files cannot block startup/load/save or be replaced by a save. Accepted reads are bounded to the file size plus one byte.
- Very narrow terminals no longer truncate mutation counts on the right. When title and stats do not fit together, complete counts move to their own wrapped rows, including legacy carriers.
- Invalid object-valued config versions no longer trigger coercion errors, and delayed loads cannot roll back newer settings snapshots. Host YAML pre-images reject oversized and non-regular files before reading content or changing settings.
- Reused tool IDs remain ledger-owned: old read groups do not reappear natively, and replay/provisional migration cannot borrow another run's results or counts.
- Local native advisor expansion and initial per-card overrides preserve the full body independently of global Ctrl+O, including resize.
- Shell continuations within words no longer split Git subcommands or discard proven commit hashes.
- Native edit create/upsert uses the actual before/after delta instead of its all-add diff: no-ops disappear, overwrites count removed lines, and unproven pre-images cannot yield exact counts. Write/edit contention shares the lifecycle guard.
- HUB no longer treats prototype keys as launch operations. Default shortcut keys are cached, and short Unicode prefixes no longer copy the entire input.

---

## 1.4.7 — 9 октября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.8.6. Публичный диапазон `engines.omp >= 18.0.1` сохранён.

---

### Changed

- Updated the supported OMP version to 18.8.6. Support for OMP 18.0.1 and later is preserved.

---

## 1.4.6 — 6 октября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.6.3. Публичный диапазон `engines.omp >= 18.0.1` сохранён.
- Зарезервирована клавиша `space` (в OMP 18.6.3 она занята под запись голоса push-to-talk), чтобы плагин не предлагал назначить её на переключение режимов.

### Исправлено

- Настройка горячих клавиш больше не разрешает выбирать системные комбинации хоста (раньше их можно было выбрать, но хост перехватывал нажатия первым и плагин не реагировал).
- В карточках vibe в итоговом счётчике теперь учитываются воркеры, остановленные координатором, а в строках с ошибками убраны лишние спецсимволы в путях.
- Защищён от `NaN` подсчёт сэкономленных токенов в сводке хода, если модель отдаёт нестандартные метрики.

---

### Changed

- Updated the supported OMP version to 18.6.3. Support for OMP 18.0.1 and later is preserved.
- Reserved the `space` key (assigned to speech-to-text push-to-talk in OMP 18.6.3) so shortcut configuration does not suggest it for mode switching.

### Fixed

- Shortcut configuration no longer accepts host application chords (previously allowed, but intercepted by the host first so the plugin never responded).
- Vibe cards now include workers terminated by the director in total counts, and path formatting in error rows is cleaned up.
- Guarded against `NaN` in post-turn token savings calculations when models return non-standard usage metrics.
---

## 1.4.5 — 5 октября 2026

### Изменено

- Обновлено на следующую версию.

---

### Changed

- Updated to the next version.

---

## 1.4.4 — 4 октября 2026

### Изменено

- Обновлено на следующую версию.

---

### Changed

- Updated to the next version.

---

## 1.4.3 — 3 октября 2026

### Изменено

- Обновлено на следующую версию.

---

### Changed

- Updated to the next version.
---

## 1.4.2 — 30 сентября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.4.4. Добавлена поддержка распознавания карточек советника с TSP-методами (`describe`, `setExpanded`, `handleNativeEvent`). Публичный диапазон `engines.omp >=18.0.1` не меняется.

---

### Changed

- Updated the supported OMP version to 18.4.4. Added support for recognizing advisor cards with TSP methods (`describe`, `setExpanded`, `handleNativeEvent`). The public range `engines.omp >=18.0.1` does not change.

---

## 1.4.1 — 29 сентября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.4.3 (включая изменения 18.4.2). Плагин передаёт хосту новый бюджет отрисовки из 18.4.2 и не возвращает полный обход транскрипта, который хост убрал. Публичный диапазон `engines.omp >=18.0.1` не меняется.

### Исправлено

- Открытая заново сессия, где агент читал `cfg://`, `proc://`, `attachment://` или `conflict://`, больше не показывает все карточки инструментов нативными рамками.
- При открытии сессии через `omp -r` или `omp -c` строка статистики последнего прогона больше не показывается дважды.
- Компактные правила для `ida`, `github`, `lsp`, `checkpoint`, `rewind`, `context_notes`, `new_context`, `memory_edit`, `retain`, `recall`, `reflect`, `learn` и `manage_skill`, `bash`, `todo`, `grep`, `find`, `eval`, `ask`, `yield`, `ast_grep`, `ast_edit` и `vibe_*` поправлены в соответствии с схемой хоста.
- Строка `edit:` интерфейс больше не подвисает, когда агент правит файл с тысячами пробелов или пустых строк подряд.
- Заголовок патча с пустым путём (`*** Update File:` в конце строки) больше не принимает следующую строку патча за путь файла.

---

### Changed

- Updated the supported OMP version to 18.4.3 (including the 18.4.2 changes). The plugin forwards the new render budget from 18.4.2 to the host and no longer restores the full transcript walk the host removed. The public range `engines.omp >=18.0.1` does not change.

### Fixed

- A resumed session in which the agent read `cfg://`, `proc://`, `attachment://`, or `conflict://` no longer shows every tool card as a native frame.
- Opening a session with `omp -r` or `omp -c` no longer shows the last run's stats row twice.
- The compact rules for `ida`, `github`, `lsp`, `checkpoint`, `rewind`, `context_notes`, `new_context`, `memory_edit`, `retain`, `recall`, `reflect`, `learn`, and `manage_skill`, `bash`, `todo`, `grep`, `find`, `eval`, `ask`, `yield`, `ast_grep`, `ast_edit`, and `vibe_*` now match the argument names and result details OMP sends more carefully.
- The `edit:` row no longer stalls the interface when the agent edits a file with thousands of consecutive spaces or blank lines.
- A patch header with an empty path (`*** Update File:` at the end of a line) no longer takes the next patch line as the file path.

## 1.4.0 — 27 сентября 2026

### Добавлено

- Вызовы `write` и `read` по адресам `proc://` и `agent://` сворачиваются в компактные строки `proc:` и `agent:` вместо нативных карточек.
- Добавлены компактные правила для инструментов `ida`, `github`, `lsp`, `checkpoint`, `rewind`, `context_notes`, `new_context`, `memory_edit`, `retain`, `recall`, `reflect`, `learn`, `manage_skill` и `wait`. `debug` и `security_scan` остаются в нативном виде.
- Компактная строка `edit:` распознаёт заголовок `*** Edit File:` из OMP 18.3.

### Изменено

- Обновлена поддерживаемая версия OMP до 18.3.4 (включая изменения 18.3.0–18.3.2). Публичный диапазон `engines.omp >=18.0.1` не меняется.

### Исправлено

- Плагин снова загружается на OMP 18.3.x: ошибка `Export named 'peelWriteUrlSelector' not found` больше не появляется (#14, спасибо @materemias за #13).
- Запись в обычный путь с суффиксом `:raw` больше не берёт снимок «до» из соседнего файла без суффикса.
- `/fork` больше не разворачивает компактный транскрипт в нативные карточки инструментов: уже показанные строки остаются компактными.
- Авто-shake, который ещё выполняется, отменяется при следующем прогоне и больше не может переписать историю под новым запросом. Такая отмена не показывает предупреждение «auto-shake failed».
- Строка статистики больше не показывает `1000k` и `1000M` на границе разрядов: такие значения выводятся как `1M` и `1B`.
- Удаление файла в многофайловой правке, не поместившееся в общий бюджет проверки, больше не пропадает: оно показывается строкой с путём без счётчиков, как и в однофайловой правке.
- Авто-shake не запускается после ответа, обрезанного по лимиту вывода: хост оставляет такой ответ, чтобы можно было попросить продолжить, и контекст для этого остаётся нетронутым.
- Предупреждения плагина показываются уведомлением OMP, а не пишутся в stderr поверх интерфейса. В сессиях без интерфейса, например у сабагентов, они уходят в журнал OMP.
- Vibe-карточки больше не теряют текст после одиночного управляющего символа C1 CSI (U+009B).

---

### Added

- `write` and `read` calls to `proc://` and `agent://` collapse into compact `proc:` and `agent:` rows instead of native cards.
- Added compact rules for `ida`, `github`, `lsp`, `checkpoint`, `rewind`, `context_notes`, `new_context`, `memory_edit`, `retain`, `recall`, `reflect`, `learn`, `manage_skill`, and `wait`. `debug` and `security_scan` stay native.
- The compact `edit:` row recognizes the `*** Edit File:` header from OMP 18.3.

### Changed

- Updated the supported OMP version to 18.3.4 (including the 18.3.0–18.3.2 changes). The public range `engines.omp >=18.0.1` does not change.

### Fixed

- The plugin loads on OMP 18.3.x again: the `Export named 'peelWriteUrlSelector' not found` error no longer appears (#14, thanks @materemias for #13).
- A write to a plain path with a `:raw` suffix no longer takes its pre-image from the neighbouring file without the suffix.
- `/fork` no longer turns the compact transcript back into native tool cards: rows already shown stay compact.
- An auto-shake still running when the next run starts is cancelled and can no longer rewrite history under the new prompt. That cancellation no longer warns "auto-shake failed".
- The stats row no longer prints `1000k` or `1000M` at a unit boundary; those values show as `1M` and `1B`.
- A file delete in a multi-file edit that exceeds the cumulative scan budget no longer disappears: it shows as a path row without counts, as a single-file delete does.
- Auto-shake no longer runs after an answer cut at the output limit: the host keeps that answer so the user can ask it to go on, and the context for that stays intact.
- Plugin warnings show as OMP notifications instead of stderr writes over the interface. Sessions without an interface, such as subagents, send them to the OMP log.
- Vibe cards no longer drop the text after a stray C1 CSI control (U+009B).

## 1.3.2 — 24 сентября 2026

### Изменено

- Обновлена поддерживаемая версия OMP до 18.2.11. Публичный диапазон `engines.omp >=18.0.1` остаётся без изменений.

---

### Changed

- Updated supported OMP version to 18.2.11. Public range `engines.omp >=18.0.1` remains unchanged.

## 1.3.1 — 23 сентября 2026

### Исправлено

- Свёрнутый транскрипт больше не перерисовывает нативную историю на каждый кадр при вводе, устраняя лаги в сверхдлинных сессиях.

### Изменено

- Хост-пин переехал с 18.2.8 на 18.2.9. Публичный floor `engines.omp >=18.0.1` не тронут.

---

### Fixed

- Collapsed transcript no longer re-renders native history on every frame during input, eliminating lag in super-long sessions.

### Changed

- Host pin moved from 18.2.8 to 18.2.9. Public floor `engines.omp >=18.0.1` unchanged.

## 1.3.0 — 22 сентября 2026

### Добавлено

- Добавлена компактная поддержка advisor notes. Настройка `Advisor nit/concern` позволяет сворачивать неблокирующие заметки советника (`nit` и `concern`) в одну строку на заметку. По умолчанию настройка выключена.
- Длинные заметки advisor теперь корректно переносятся по тем же правилам, что и штатный OMP-рендерер, без потери текста.
- При раскрытии tool output отображается полный текст заметок.
- `blocker`, неизвестные уровни, повреждённые или небезопасные данные остаются в штатном native-виде OMP.
- Добавлена безопасная обработка advisor notes при восстановлении истории, rebuild, detach и смене настроек во время работы.
- Поддержана совместимость со старыми и новыми путями компонентов OMP, включая OMP 18.2.8.

---

### Added

- Added compact support for advisor notes. The `Advisor nit/concern` setting collapses non-blocking advisor notes (`nit` and `concern`) into one row per note. The setting is disabled by default.
- Long advisor notes now wrap using the same rules as the native OMP renderer without losing text.
- Expanding tool output shows the full note text.
- `blocker`, unknown severities, malformed data, and unsafe content remain in the native OMP rendering.
- Added safe advisor-note handling during history restore, rebuild, detach, and live setting changes.
- Added compatibility with old and new OMP component paths, including OMP 18.2.8.

## 1.2.10 — 22 сентября 2026

### Добавлено

- Инструмент семантического поиска `find` больше не падает в нативную карточку: он получает компактную строку `• find: <запрос> · in <папка> · N hits · M files read` — по тем же режимам и настройкам, что `grep` и `glob`. Строка собирается только из structured args и details вызова: без читаемого запроса печатается `?`, при неизвестной форме результата остаётся один запрос, ошибка выводится обычной строкой `✗` со штатным текстом. Псевдоним `jfind` (имя модуля хоста `tools/jfind`) резолвится в то же правило, поэтому ни одно написание не уходит в native fallback. Незнакомые инструменты по-прежнему остаются нативными.

### Added

- The semantic `find` tool no longer falls back to its native card: it renders one compact row (`• find: <query> · in <dir> · N hits · M files read`) under the same modes and settings as `grep` and `glob`. The row is built only from the call's structured args and result details: an unreadable query prints `?`, an unknown result shape prints the query alone, and a failure keeps the ordinary `✗` row with the stock error text. The `jfind` spelling (the host module name `tools/jfind`) resolves to the same rule, so neither name falls open to native. Unknown tools still stay native.

### Изменено

- Хост-пин переехал с 18.2.6 на 18.2.8. Обе версии — крупные agent-side релизы (инструмент `find` со своим рендерером, централизованные magic keywords вместо модулей orchestrate/ultrathink/workflow, изменения сигнатур `judge`/eval, модуляризация browser tooling, batch-судейство, новые web-search провайдеры), но ни один файл, который патчит плагин, не изменился: `pi-tui/src/chat/*` и `pi-tui/src/chrome/*` побайтово идентичны 18.2.6, все методы `TranscriptContainer`, `ToolExecutionComponent`, `ReadToolGroupComponent`, `resetDisplay()` и фингерпринты всех 6 листьев сохранены, а единственная правка `tui.ts` — аддитивный Glyph Protocol hook перерисовки. Публичный пол `engines.omp >=18.0.1` не тронут.

### Changed

- Host pin moved from 18.2.6 to 18.2.8. Both versions are major agent-side releases (the `find` tool with its own renderer, centralized magic keywords replacing the orchestrate/ultrathink/workflow modules, `judge`/eval signature changes, modularized browser tooling, judged-batch evaluation, and expanded web-search providers), but no file patched by this plugin changed: `pi-tui/src/chat/*` and `pi-tui/src/chrome/*` are byte-identical to 18.2.6, all methods on `TranscriptContainer`, `ToolExecutionComponent`, `ReadToolGroupComponent`, `resetDisplay()` and all 6 leaf fingerprints remain preserved, and the sole `tui.ts` edit is an additive Glyph Protocol repaint hook. The public floor `engines.omp >=18.0.1` is untouched.

## 1.2.9 — 18 сентября 2026

### Добавлено

- Поддержка тем вынесена в отдельный модуль для улучшения работы плагина.

### Added

- Theme support moved to a dedicated module for improved plugin operation.

### Исправлено

- Коммиты с многострочными сообщениями больше не пропадают из журнала. Если агент или пользователь создавал коммит с телом через перенос строки (`git commit -am "заголовок\n\nтело"`), токенизатор команд считал символ переноса строки внутри кавычек недопустимым и молча отбрасывал команду целиком: карточка не рисовалась во время работы и не попадала в сводку `• git commit: ...` после хода. Теперь переносы строк внутри кавычек, экранированные переносы `\` и команды, разделённые переносами строк, разбираются штатно.

### Fixed

- Multiline git commit messages no longer disappear from the log. When an agent or user created a commit with a body separated by newlines (`git commit -am "subject\n\nbody"`), the shell command tokenizer treated newlines inside quotes as invalid and silently dropped the command: no card was rendered during the run and no `• git commit: ...` summary was emitted at the end of the turn. Newlines inside quotes, line continuations `\`, and newline-separated commands are now parsed as expected.

### Изменено

- Хост-пин переехал на OMP 18.2.5. Масштабная архитектурная модулизация: TUI-компоненты чата, хром и движок тем перенесены из `@oh-my-pi/pi-coding-agent` в `@oh-my-pi/pi-tui`. Все 8 патчируемых методов `TranscriptContainer` и 8 методов `ToolExecutionComponent` полностью сохранены по сигнатурам и арностям. Группа чтений, активность инструментов и `resetDisplay()` (`\x1b[3J`) по-прежнему на месте. Типы темы отвязаны от внутренних путей хоста через структурный интерфейс `theme-types.ts`. Компоненты `SkillMessageComponent` и `LateDiagnosticsMessageComponent` перешли на нативные приватные поля ECMAScript (`#message`, `#files`), для них реализовано безопасное распознавание и скрейпинг дочерних узлов.

### Changed

- Host pin moved to OMP 18.2.5. Architectural modularization in the host relocated chat TUI components, chrome, and the theme engine from `@oh-my-pi/pi-coding-agent` into `@oh-my-pi/pi-tui`. All 8 patched methods on `TranscriptContainer` and 8 on `ToolExecutionComponent` remain intact with identical signatures and arities. Read tool grouping, tool activity, and `resetDisplay()` (`\x1b[3J`) remain preserved. Theme types are decoupled from internal host paths via a structural `theme-types.ts` interface. Skill and late diagnostics components moved to ECMAScript private fields (`#message`, `#files`) and are now scraped through rendered child trees.

## 1.2.8 — 11 сентября 2026

### Исправлено

- История снова доступна во время работы агента. Пока идёт один длинный ход, строки завершённых вызовов уходят в обычную прокрутку терминала — вместе с предыдущими ходами и вашим собственным запросом. Раньше весь ход держался в живой области, и один незавершённый блок в его начале запирал всё, что выше: видно было только то, что уместилось на экране, а проскроллить к прошлым записям удавалось лишь после конца хода. Это была регрессия перехода на транскрипт OMP 18.0.1: там построчный учёт живой области заменили состоянием целого блока, а условие «строка ещё может измениться» осталось прежним. Сворачивание строк в конце хода сохранилось во всех режимах.

### Изменено

- Хост-пин переехал с 18.1.15 на 18.1.17. Изменено 77 путей агента и три файла `pi-tui`; добавлены экспериментальное управление контекстом через заметки, автосохранение планов, условия `/loop` и Vim-режим редактора, ничего не удалено. Критическая поверхность плагина не сдвинулась: контейнер транскрипта, карточка инструмента, группа чтений, composer, роутер, keybindings и скопированные внутренние контракты побайтово те же; 13 проб методов и их arity прошли. В `pi-tui` отдельно проверен отзыв опубликованной истории: `resetDisplay()` сохранил arity 0 и единственный `\x1b[3J`. Из-за исчерпанного лимита провайдера живой smoke дошёл только до запуска TUI; путь прокрутки проверен двумя интеграционными canary-тестами против реального контейнера 18.1.17.

### Fixed

- Open-turn history is reachable again. While one long turn runs, settled call rows retire into normal terminal scrollback — together with earlier turns and your own prompt. Previously the whole turn was held live, and one unfinished block at its head locked everything above it: only the rows fitting the screen were visible, and past entries were scrollable only after the turn ended. This was a regression of the 18.0.1 transcript migration, where per-row live accounting was replaced with whole-block state while the "row may still change" condition stayed. End-of-turn collapsing is preserved in every mode.

### Changed

- Host pin moved from 18.1.15 to 18.1.17. 77 agent paths and three `pi-tui` files changed; notes-backed experimental context management, plan autosave, `/loop` conditions and Vim editing added, nothing removed. The plugin's critical surface did not move: transcript container, tool card, read group, composer, router, keybindings and copied internal contracts are byte-identical; 13 method and arity probes passed. The published-history retraction was checked separately in `pi-tui`: `resetDisplay()` keeps arity 0 and the single `\x1b[3J`. Provider quota exhaustion limited the live smoke to TUI startup; the scroll path is covered by two integration canary tests against the real 18.1.17 container.

### Исправлено

- Исправлено отображение карточек инструментов при чтении рядом с другим инструментом.

### Fixed

- Fixed tool card rendering for a read beside another tool.

## 1.2.6 — 2 сентября 2026

### Исправлено

- Исправлена совместимость с протоколом вывода инструментов последней версии.

### Fixed

- Fixed compatibility with the latest version's tool output protocol.

## 1.2.5 — 29 августа 2026

### Исправлено

- Значение, навязанное переменной окружения, больше не записывается в файл настроек: раньше, если сессия начиналась с плагином, отключённым такой переменной, сохранение любой другой настройки отключало плагин насовсем. Сообщение о том, что переменная окружения перекрывает сохранённое значение, теперь появляется и в этом случае.
- Строки рабочих сессий, которые ещё не завершились, больше не выглядят как завершившиеся ошибкой.
- Краткая сводка коммита больше не приписывает себе хэш, в котором не уверена: вывод хуков коммита раньше мог быть принят за настоящий хэш.
- Переключение цветовой темы теперь сразу перекрашивает компактные строки, а не оставляет их в старых цветах до перезапуска.
- Горячая клавиша, набранная заглавной буквой, теперь действительно срабатывает: раньше она принималась и сохранялась, но привести её в действие было нельзя.
- Окно настроек больше не ломает раскладку, когда в тексте встречаются широкие символы — например, китайские или японские.
- Строки напоминаний с чекбоксами больше не искажаются при упрощённом наборе символов.
- При восстановлении более ранней сессии код завершения команды больше не берётся из текста, который эта команда напечатала.
- Если хост не предоставляет одну из поверхностей, которые регистрирует плагин, пропускается только эта возможность, а не загрузка всего плагина.

### Изменено

- Плагин проверен на OMP 18.0.10 и теперь собирается против него. Требования к версии OMP не изменились: минимально поддерживаемая — 18.0.1. Дописывать ничего не пришлось: журнал и карточка инструмента в 18.0.9 и 18.0.10 остались в точности прежними. Единственное смежное изменение — повтор хода после ошибки: OMP теперь проигрывает заново тот же набор инструментов и убирает старую карточку перед новой, а плагин умеет это поглощать.

## 1.2.4 — 28 августа 2026

### Исправлено

- Плагин больше не требует, чтобы OMP отдавал ему сторонний пакет ради одной строки с длительностью: нужный расчёт теперь свой, и на установке OMP одним файлом плагин загружается без доустановки чего-либо.

## 1.2.3 — 28 августа 2026

### Добавлено

- Справа от строки с итогом хода теперь можно показывать время ответа — местное, в виде `— 16:33`. Оно окрашено тем же серым, каким в компактных строках набрано имя файла: чуть светлее самой строки, поэтому читается как отметка сбоку, а не как ещё один её пункт. Время берётся из момента, когда ход завершился, поэтому при возврате истории на экран видно время самого ответа, а не время перерисовки. Включается и выключается отдельным пунктом `Add local time` в настройках строки.

### Исправлено

- Длинный ответ больше не теряет свои первые строки. После завершения хода верх ответа иногда оставался выше видимой части экрана и не попадал в историю терминала: прокрутить к нему было нельзя. Причин было две. Плагин перерисовывал историю только тогда, когда в неё уже уехала свёрнутая строка с итогом хода, а у длинного ответа без вызовов инструментов такой строки нет вообще — при этом сам ответ уже был частично выписан наверх по мере набора. И новый OMP отдаёт полную историю через отдельный путь, которого плагин не видел, поэтому история уходила в терминал в обычном виде, минуя компактный. Теперь перерисовка запускается, как только наверх ушла хотя бы одна строка, а полная история проходит через тот же компактный вид, что и экран.

### Изменено

- Плагин проверен на OMP 18.0.8 и теперь собирается против него. Требования к версии OMP не изменились: минимально поддерживаемая — 18.0.1. Ничего дописывать не потребовалось: всё, от чего зависит компактный вид, в этом выпуске осталось прежним. Сам OMP завёл собственный показ длительности хода в своей строке расхода — он выключен по умолчанию, живёт отдельно от строки плагина и с ней не пересекается.

## 1.2.2 — 24 августа 2026

### Исправлено

- Строки read между циклами выполнения задачи моделью теперь не оказываются в другом цикле, как могло быть раньше.
- Клавиша переключения вида вывода больше не возвращает настройки OMP к значениям по умолчанию. Раньше нажатие цикла вида (по умолчанию `alt+c`) могло молча сбросить настройки, которые держит сам OMP, — например, `recap.enabled` или скрытие блока размышлений: в host-файл сохранялась копия из конфига плагина, а не то, что OMP отдаёт на самом деле. Теперь при сохранении берётся живое значение из OMP, как это уже было у диалога настроек.

### Изменено

- Строки о Git-командах больше не исчезают после перезапуска.
- Проведён комплексный рефакторинг кода.

### Проверено

- Требования к OMP не менялись: закреплённый host — **18.0.3**, минимальная поддерживаемая версия — **18.0.1**.

## 1.2.1 — 24 августа 2026

### Исправлено

- Настройки снова сохраняются, когда в конфиге OMP есть многострочный текст. Раньше такой конфиг мог остановить сохранение: перед записью плагин читает главный `config.yml` OMP, чтобы иметь точный слепок для отката, и отказывается продолжать, если чтение нельзя считать надёжным. Охраняющий это чтение подсчёт глубины считал неверно: многострочные значения в кавычках на каждом переносе строки сбрасывали состояние кавычек, а блочные скаляры (`|`, `>`) были ему незнакомы, поэтому их отступы шли в глубину вложенности. Штатному конфигу с многострочным системным промптом и примером с отступами внутри хватало, чтобы превысить предел глубины 16, — и сохранение отказывалось с ошибкой о превышении вложенности. Ничего не портилось: отказ происходил до записи, — но и применить изменения было нельзя. Касалось это только сохранений, которые трогают собственные строки настроек OMP, — те две, что плагин переопределяет: показ recap и скрытие блока размышлений модели.
- Плагин больше не теряет свои настройки, когда каталог конфигурации OMP задан абсолютным путём. Абсолютный `PI_CONFIG_DIR` внутри домашнего каталога принимался, а затем к нему второй раз приклеивался домашний каталог — плагин молча читал и писал свои настройки по несуществующему пути. Со стороны это выглядело так, будто настройки не сохраняются и каждый раз возвращаются к значениям по умолчанию.
- Сохранение одной настройки больше не сбрасывает соседнюю. Значения, пришедшие в сохраняемом наборе пустыми, перезаписывали то, что уже лежало в файле, — и нетронутая настройка откатывалась к значению по умолчанию. Касалось это верхнего уровня настроек и групп статистики и авто-shake.

### Изменено

- Крутилка «ещё думаем» стала легче: пока агент работает, плагин обновляет её около двенадцати раз в секунду, и каждое обновление заново собирало список выполняющихся действий — даже когда он пуст. Теперь список не пересобирается: на экране ничего не меняется, просто машина делает меньше лишней работы за долгий ход.
- Пример вывода `/vibe` в обоих README приведён в соответствие с тем, что рендер печатает на самом деле: у двухстрочной карточки воркера появилась рамка, у живой сессии — кадр braille-спиннера, а формат длительности был неверным. Теперь образец закреплён тестом, чтобы снова не разойтись с реальностью.

### Проверено

- Требования к OMP не менялись: закреплённый host — **18.0.3**, минимальная поддерживаемая версия — **18.0.1**.

## 1.2.0 — 23 августа 2026

### Исправлено

- В диалоге настроек снова работают стрелки — в том числе в терминалах, которые присылают их не так, как большинство: раньше в таких терминалах курсор двигался только клавишами `j` и `k`. Спасибо [**@materemias**](https://github.com/materemias)
- Сочетания со стрелками, где зажат модификатор (Shift, Alt, Ctrl), больше не двигают курсор и не переключают значения.
- После того как контекст автоматически встряхивался, завершённые чтения перестали скрываться и разворачивались обратно в полные карточки. Теперь после встряски вид законченного хода остаётся таким же, каким он был до неё.
- При возвращении в сохранённую сессию история снова показывается компактно. Раньше восстановленные чтения разворачивались в полные карточки, если агент размышлял или отвечал между двумя чтениями одного хода, — а так бывает почти всегда.
- Сообщения о завершении фоновых процессов и заданий больше не разрывают компактный лог пустыми строками сверху и снизу: такая строка встаёт вплотную к соседним и уходит вместе с остальной рутиной, когда шаг закончен.
- Возобновление сессии больше не показывает рутину ходов, которые уже закончились ответом. Раньше восстановленная история всегда разворачивалась полным журналом, даже если выбран вид, где такая рутина убирается: на экране оставались чтения, поиски и команды из ходов, ответ на которые был получен давно. Теперь восстановленная история выглядит так же, как сразу после ответа в выбранном виде, а полный журнал остаётся у тех, кто его и выбрал.
- Спокойный вид больше не оставляет на экране рутину прерванного или упавшего хода: чтения, поиски и команды такого хода теперь уходят так же, как после обычного ответа. Раньше стоило прервать агента или получить ошибку — и на экране оставался полный журнал хода, хотя выбран был именно тот вид, где рутины не должно быть. Разбирать незавершённую работу по-прежнему удобно в двух других видах, а строка с хешами созданных коммитов остаётся и на прерванном ходе.
- В спокойном виде из восстановленной истории пропали и сообщения о завершении фоновых заданий. Раньше такая строка оставалась единственной посреди убранной истории, потому что не было понятно, какому ходу она принадлежит; теперь она подчиняется выбранному виду, как и всё остальное.

### Добавлено

- Появилась горячая клавиша `alt+c`, которая по кругу переключает вид вывода: компактный, живой, очищающий, выключенный плагин и снова компактный. Диалог настроек для этого открывать не нужно, а после нажатия печатается одна строка о том, что применится. Переключение вступает в силу с начала следующей работы агента, а при выключении последний выбранный вид сохраняется. Само сочетание можно сменить в настройках на любое незанятое — оно начнёт работать после перезапуска OMP.

### Изменено

- Работа в режиме `/vibe` стала компактнее: вместо уже убитых или простаивающих сабагентов выводятся только активные. На каждую сессию приходится одна-две короткие строки — состояние, имя, сколько ходов сделано, сколько идёт текущий, какая модель и чем сессия занята прямо сейчас.
- Короткий вид параллельных рабочих сессий в режиме `/vibe` стал отдельным переключателем. По умолчанию он включён; если выключить — эти сессии снова показываются штатными карточками OMP.
- Сообщение о завершении запущенного процесса теперь показывает сам OMP — плагин больше не рисует эту строку сам.
- Вызов внешнего устройства больше не выглядит как запись файла: в строке видно само устройство и его операцию, а такие вызовы больше не попадают в учёт изменений файлов.
- В спокойном виде после ответа остаётся строка с хешами созданных коммитов, если показ Git включён. Созданные коммиты — единственное, что этот вид больше не прячет: без такой строки лог утверждал бы, что ничего не произошло, там где история изменилась. Сами Git-действия во время работы по-прежнему скрыты, изменения файлов тоже, а если показ Git выключить — строки не будет.

### Проверено

- Плагин рассчитан на актуальный OMP: закреплённый host — **18.0.3**, поддержка более старых версий прекращена, минимальная поддерживаемая версия — **18.0.1**.
- Плагин переведён на новый OMP 18.0.1. В этой версии OMP переписал внутреннее устройство журнала: строки уходят в неизменяемую историю пачками, а у каждого блока появилось явное состояние. Плагин, собранный под 18.0.0, на 18.0.1 просто не узнаёт журнал и молча отдаёт весь вывод штатному интерфейсу — поэтому вместе с обновлением поднята и минимальная версия. После перевода компактный вид, тихий вид, восстановление истории и сообщения о фоновых заданиях снова работают на живом OMP 18.0.1.
- Плагин проверен на OMP 18.0.3. Эта версия ничего не изменила в том, за что плагин держится: журнал остался прежним, а карточка инструмента лишь научилась не сжиматься там, где её содержимое и так короткое. Компактный вид, тихий вид, восстановление истории и живой ход проверены на живом OMP 18.0.3.

## 1.1.3 — 22 августа 2026

### Исправлено

- Карточки запуска процессов в hub (🚀 Launch — старт и логи supervised-процессов) теперь тоже сворачиваются в короткую строку вместо большой «родной» рамки.
- Действия, запущенные тем же сообщением рядом с такими карточками, больше не остаются большими.
- Bash-команды, которые OMP показывает в рамке, тоже сворачиваются в короткую строку, а не висят большой карточкой всё время выполнения скрипта.
- Когда запущенный процесс завершается, это показывается своей спокойной строкой.

## 1.1.2 — 21 августа 2026

### Исправлено

- После продолжения сессии (`omp -c` / resume) история с чтением внутренних ссылок вроде `skill://` и `agent://` снова остаётся короткими строками, а не пустыми или огромными «родными» карточками.
- Когда агент запускает несколько bash-команд почти одновременно, они тоже сворачиваются в короткие строки, а не остаются большими карточками на весь ход.

### Проверено

- Закреплённый development/release-gate host — штатный OMP **17.4.0**; публичный порог `engines.omp` по-прежнему **>=17.2.12**.

## 1.1.1 — 20 августа 2026

### Исправлено

- Инструменты write/edit показываются короткой строкой, не дожидаясь, пока модель закончит работу над файлом: правки и записи сворачиваются уже пока аргументы ещё идут потоком, а не только после завершения. Большая карточка write/edit больше не висит на экране до конца вызова.

## 1.1.0 — 19 августа 2026

### Исправлено

- Восстановлено компактное отображение после зафиксированной навигации по `/tree` и `/branch` (восстановление session_tree / session_branch).
- LLM-компакция и пересборка свёрнутого транскрипта сохраняют историю компактной, а не разворачивают её в нативный вид.
- Когда `/shake` стирает вывод инструментов из контекста и заново перерисовывает карточки чтения файлов, эти куски больше не остаются в нативном виде, а заново оборачиваются плагином в компактный.
- Более безопасный счётчик изменённых строк. Раньше, чтобы вывести счётчик, плагину надо было прочитать файл до того, как модель начнёт его переписывать, — это было опасно. Теперь это не требуется, а для приватности плагин не считывает количество строк у файлов вне рабочего каталога.
- Дополнительная защита конфига плагина от конфликтов перезаписи: если сохранение настроек сбилось, экран и файл не остаются «наполовину старыми, наполовину новыми», а повторные сохранения подряд не мешают друг другу.
- Повреждённый файл настроек при сохранении больше не затирается молча значениями по умолчанию.
- Меню `/compact-settings` удобнее: выбранный пункт не «прыгает», в поле числа нельзя случайно вставить ерунду.
- Если плагин один раз понял, что с этой версией OMP ему не состыковаться, простой выключатель в настройках не заставляет его снова и снова пытаться «вклиниться»: до новой сессии остаётся обычный вид OMP.
- Идентичность сообщения в RunStats (responseId / provider / model / digest) — строка статистики внизу хода реже врёт, когда ответы ассистента похожи друг на друга.
- Крутилка «ещё думаем» не крутится впустую, когда ждать уже нечего.
- Смена сессии, неполный старт и запоздалые «действие всё-таки закончилось» переносятся спокойнее.
- Реестры инструментов с null-прототипом; подгонка ширины строки мутаций; однократное предупреждение при сбоях аудита и декоративных элементов.

### Расширена функциональность, чтобы идти в ногу с OMP

- Компактные однострочники: вставка правил, напоминание о todo, пользовательские `!bash`/`$python`, skill, поздняя диагностика — всё это теперь приводится к компактному виду.
- Закреплённый development/release-gate host: штатный OMP **17.3.8** (публичный порог `engines.omp >=17.2.12` не меняется).

### Небольшие изменения

- Русский README — основной в репозитории; английский лежит в `README.en.md`.
- Включён `noUncheckedIndexedAccess`; выделены небольшие общие хелперы.
- В ARCHITECTURE описано измеренное удержание памяти `#states`.
- Релизы переписаны на двух языках.
- Если экран OMP окажется совсем незнакомым, плагин сам отступит к обычному виду OMP.

### Проверено

- Гейт на штатном OMP 17.3.8: **1175** тестов, **0** падений, **6546** проверок в **28** файлах.
- TypeScript + линт и формат Biome + синхронизация метаданных Marketplace.

## 1.0.4 — 17 августа 2026

### Исправлено

- Поведение auto-shake стало безопаснее для сессий с большим количеством фоновых процессов и скриптов: он не срабатывает, пока ход ещё закрывается.
- Подсчёт изменений в файлах не подвешивает экран на странных или слишком длинных путях.
- Очень длинные подписи к действиям обрезаются аккуратнее, без поломки редких букв.

### Изменено

- Когда агент удаляет файл, это отдельная красная строка, а не «правка, где ничего не добавили». Если количество убранных строк можно посчитать честно — цифра красная и точная.
- Удаление файла без возможности отследить количество изменённых строк теперь сохраняется в логе строкой `delete` без статистики, а не скрывается полностью: неизвестное число не придумывается, но видно, какой файл убрали.
- Инструменты стали определяться по общему шаблону — это расширяет поддержку версий.

## 1.0.3 — 14 августа 2026

### Исправлено

- Автоматический shake выполняется только после успешного завершения сбора аудит-свидетельств. При неудавшемся или прерванном сборе (таймаут барьера, переключение или завершение сессии) shake пропускается, а не удаляет результаты инструментов, ещё не доставленные модели.
- Если задача завершилась неудачей или была прервана, её строки больше не висят вечно: при следующем успешном завершении новой задачи они приводятся к компактному виду.
- Отголоски прошлого хода больше не портят следующий: короткий вид не срывается в огромные карточки без причины.
- Исправлена ошибка, из-за которой фоновые bash-скрипты и подобные инструменты могли заставить плагин считать, что началась новая задача. Поздние результаты, приходящие после того как статистика посчитана и задача считается завершённой, больше не воспринимаются как начало новой задачи и не ломают статистику.
- Диалог настроек держит сфокусированную строку видимой на низких терминалах: он читает живую высоту терминала из host TUI, передаваемого в `ui.custom`, и рисует окно настроек корректно.
- Исправлена ошибка, при которой последовательное сохранение из двух разных сессий на одной машине ломало конфиг плагина.
- Если файл настроек плагина не сохранился, связанные переключатели в OMP возвращаются как было: меню и реальность не расходятся.
- Повреждённые настройки при сохранении не перезаписываются молча значениями по умолчанию.
- Улучшения и правки кода, определения Git-команд и вызовов инструментов: строки про Git выглядят чище — без лишней иконки ошибки, короткие служебные флаги Git тоже узнаются, у коммита без темы по-прежнему виден хэш.

### Изменено

- Лишние поля в файле настроек, которых эта версия ещё не знает, при сохранении не выбрасываются — чтобы не потерять то, что вы или новая версия туда положили.

## 1.0.2 — 13 августа 2026

### Исправлено

- Исправлена ошибка, из-за которой в длинных сессиях после компакта плагин мог терять отслеживание одного логического хода, не выводить статистику и переключать вывод инструментов на нативный вид.

### Добавлено

- Инструменты `browser`, `computer`, `resolve` и `reject` выводятся компактными однострочными строками, а `ask` сохраняет нативную интерактивную поверхность.
- Закреплённый development/release host обновлён до штатного OMP 17.3.1 при сохранении публичной совместимости с OMP `>=17.2.12`.

## 1.0.1 — 12 августа 2026

Полировка публичного релиза. Этот патч-релиз не меняет поведение плагина, но подтягивает публичный репозиторий, метаданные релиза, документацию и приватность.

### Изменено

- В оба README добавлены GIF-демонстрации «до/после» со ссылками на исходные MP4-записи.
- Нормализованы все 11 пар replay-фикстур и эталонов: убраны сырые следы происхождения сессий, машинные пути, таймстемпы, внутренние пространства имён, метки воркеров и длинные ID вызовов инструментов.
- Перегенерация replay теперь требует внешний неотслеживаемый `OMP_REPLAY_MANIFEST`.
- Исправлены границы в описании архитектуры, примеры расширения, инструкции по обновлению и указания по проверке для контрибьюторов.
- Включён `noUnusedLocals`, усилены контракты на раскладку репозитория и метаданные релиза.

### Проверено

- Строгие проверки TypeScript и Biome.
- Проверка ссылок в README и документации.
- Проверки содержимого пакета и dry-run для Marketplace.

## 1.0.0 — 12 августа 2026

Первый публичный выпуск.

### Зачем плагин

OMP по ходу задачи показывает много больших карточек: чтения, поиски, команды, правки. Через несколько шагов в этом трудно найти главное. omp-compact меняет только отображение: выполнение инструментов остаётся нативным, а активность инструментов в терминале становится легче просматривать.

### Главное

- Три режима отображения:
  - **live** (по умолчанию) — после удачного ответа убирает шум и оставляет суть: правки файлов, сводку коммитов и по желанию статистику;
  - **compact** — весь короткий след остаётся на экране;
  - **clear** — почти только ответ, максимально тихо.
- Политика сохранения важного на виду: строки об изменениях файлов и Git остаются в логе навсегда — если только не включён режим `clear`.
- Статистика в терминале показывает траты времени и токенов по каждой задаче отдельно.
- Опциональная чистка контекста авто-shake: после превышения контекстом порога в N токенов или после каждой задачи.
- Плагин не меняет, *что* агенту разрешено делать — только *как* это выглядит.
- Есть меню `/compact-settings`.
- Восстановление в той же сессии после `/tree` и `/shake`, без перезапуска OMP.
- Fail-open к нативному виду для незнакомых, интерактивных, развёрнутых и несовместимых TUI-поверхностей: сессия из-за плагина не должна падать.

### Совместимость

- OMP **17.2.12 и новее**.
- Первый релиз проверяли на OMP 17.2.12.

### По умолчанию

- Порог для опционального авто-`/shake`: **120 000** (единиц размера контекста в настройках). **0** — после каждого подходящего хода.

---

## Ссылки на сравнение версий

- [Не выпущено ← 1.2.5](https://github.com/arksdev/omp-compact/compare/v1.2.5...HEAD)
- [1.2.5 ← 1.2.4](https://github.com/arksdev/omp-compact/compare/v1.2.4...v1.2.5)
- [1.2.4 ← 1.2.3](https://github.com/arksdev/omp-compact/compare/v1.2.3...v1.2.4)
- [1.2.3 ← 1.2.2](https://github.com/arksdev/omp-compact/compare/v1.2.2...v1.2.3)
- [1.2.2 ← 1.2.1](https://github.com/arksdev/omp-compact/compare/v1.2.1...v1.2.2)
- [1.2.1 ← 1.2.0](https://github.com/arksdev/omp-compact/compare/v1.2.0...v1.2.1)
- [1.2.0 ← 1.1.3](https://github.com/arksdev/omp-compact/compare/v1.1.3...v1.2.0)
- [1.1.3 ← 1.1.2](https://github.com/arksdev/omp-compact/compare/v1.1.2...v1.1.3)
- [1.1.2 ← 1.1.1](https://github.com/arksdev/omp-compact/compare/v1.1.1...v1.1.2)
- [1.1.1 ← 1.1.0](https://github.com/arksdev/omp-compact/compare/v1.1.0...v1.1.1)
- [1.1.0 ← 1.0.4](https://github.com/arksdev/omp-compact/compare/v1.0.4...v1.1.0)
- [1.0.4 ← 1.0.3](https://github.com/arksdev/omp-compact/compare/v1.0.3...v1.0.4)
- [1.0.3 ← 1.0.2](https://github.com/arksdev/omp-compact/compare/v1.0.2...v1.0.3)
- [1.0.2 ← 1.0.1](https://github.com/arksdev/omp-compact/compare/v1.0.1...v1.0.2)
- [1.0.1 ← 1.0.0](https://github.com/arksdev/omp-compact/compare/v1.0.0...v1.0.1)
- [1.0.0](https://github.com/arksdev/omp-compact/releases/tag/v1.0.0)

---

# omp-compact changelog

In plain words — what changed for a person working in OMP with this plugin.

---

## 1.2.5 — 29 August 2026

### Fixed

- A setting forced by an environment variable is no longer written into the saved settings file: previously, starting a session with the plugin disabled through an environment variable and then saving any unrelated setting disabled the plugin for good. The notice explaining that an environment variable overrides a saved value now appears in that case too.
- Rows for worker sessions that are still finishing are no longer drawn as failures.
- The commit summary no longer credits a commit hash it cannot recognise with confidence — output from commit hooks could previously be mistaken for the real thing.
- Switching the colour theme now repaints the compact rows immediately, instead of leaving them in the old colours until a restart.
- A shortcut typed with a capital letter now works: it used to be accepted and saved, but could never actually fire.
- The settings window no longer breaks its layout when the text contains wide characters such as Chinese or Japanese.
- Reminder rows with checkboxes are no longer mangled when the simplified symbol set is in use.
- When restoring an earlier session, a command's exit status is no longer taken from the text the command printed.
- If the host does not provide one of the surfaces the plugin registers, that single feature is skipped instead of the whole plugin failing to load.

### Changed

- The plugin is verified on OMP 18.0.10 and now builds against it. OMP version requirements are unchanged: the minimum supported release is still 18.0.1. Nothing needed adding: the transcript and the tool card are byte-identical in 18.0.9 and 18.0.10. The only adjacent change is repeating a failed turn: OMP now replays the same tool batch and removes the stale prior-turn card before the fresh one, which the plugin already absorbs.

## 1.2.4 — 28 August 2026

### Fixed

- The plugin no longer needs OMP to hand it a separate package just to spell out a duration: that small calculation is now its own, so on a single-file OMP install the plugin loads without anything extra alongside it.

## 1.2.3 — 28 August 2026

### Added

- The turn's summary row can now carry the time of the answer beside it — local, as `— 16:33`. It takes the same grey the compact rows give a file name: a shade brighter than the row itself, so it reads as a note alongside rather than another item inside. The time comes from the instant the turn finished, so when history is brought back to the screen it reports the time of the answer, not the time of the repaint. Turn it on or off with its own `Add local time` entry in the row settings.

### Fixed

- A long answer no longer loses its first lines. After the turn finished, the top of the answer sometimes stayed above the visible screen and never reached terminal history, so scrolling could not bring it back. Two causes. The plugin repainted history only once a folded summary row for the turn had already moved up there, and a long answer with no tool calls has no such row at all — while the answer itself was already partly written out above as it streamed. And newer OMP hands over complete history through a separate path the plugin did not watch, so that history reached the terminal in its plain form, bypassing the compact one. The repaint now runs as soon as any row has moved up, and complete history goes through the same compact view as the screen.

### Changed

- The plugin is verified on OMP 18.0.8 and now builds against it. OMP version requirements are unchanged: the minimum supported release is still 18.0.1. Nothing needed adding: everything the compact view depends on stayed the same in this release. OMP itself gained its own turn-duration display in its usage row — off by default, separate from the plugin's row, and with no overlap.

## 1.2.2 — 24 August 2026

### Fixed

- Read rows from one cycle of the model's work no longer end up in another cycle, as could happen before.
- The output-view hotkey no longer resets OMP's own settings to their defaults. Pressing the view cycle (`alt+c` by default) could silently reset settings OMP itself keeps — `recap.enabled`, or hiding the thinking block, for example: a copy from the plugin's own config was written into the host file instead of what OMP actually reports. The live value from OMP is now used when saving, exactly as the settings dialog already did.

### Changed

- Rows about Git commands no longer disappear after a restart.
- A comprehensive refactor of the code.

### Verified

- OMP requirements are unchanged: pinned host **18.0.3**, minimum supported version **18.0.1**.

## 1.2.1 — 24 August 2026

### Fixed

- Settings save again when OMP's own config file holds multi-line text. Previously such a config could stop a save: before writing anything, the plugin reads OMP's main `config.yml` to capture an exact pre-image for rollback, and it refuses to proceed when that read cannot be trusted. The depth pre-scan guarding that read miscounted: quoted scalars spanning several lines had their quote state reset at every line break, so continuation lines were scanned as structure, and block scalars (`|`, `>`) were unknown to it, so their indented content counted as nesting depth. A stock config with a multi-line system prompt and an indented example inside was enough to trip the depth limit of 16, and the save was refused with an error about exceeding nesting depth. Nothing got corrupted — the refusal happened before any write — but the change could not be applied either. This only affected saves touching OMP's own settings rows, the two the plugin overrides: showing recap and hiding the model's reasoning block.
- The plugin no longer loses its settings when the OMP config directory is given as an absolute path. An absolute `PI_CONFIG_DIR` pointing inside the home directory was accepted and then joined onto `$HOME` a second time, so the plugin silently read and wrote its own settings at a path that does not exist. From the outside it looked as if the settings were never saved and reverted to defaults every time.
- Saving one setting no longer resets a neighbouring one. Values that arrived empty in a settings patch overwrote what was already in the file, so an untouched setting fell back to its default. This affected the top level of the settings and the statistics and auto-shake groups.

### Changed

- The "still thinking" spinner is cheaper: while the agent works, the plugin refreshes it about twelve times a second, and each refresh rebuilt the whole list of in-flight actions — even when the list was empty. The list is no longer rebuilt, so nothing changes on screen, but the machine does less redundant work across a long turn.
- The `/vibe` output sample in both READMEs now matches what the renderer actually prints: the two-line worker card carries its frame, a running session shows a braille spinner frame, and the duration format was wrong. The sample is now pinned by a test, so it cannot drift from reality again.

### Verified

- OMP requirements are unchanged: pinned host **18.0.3**, minimum supported version **18.0.1**.

## 1.2.0 — 23 August 2026

### Fixed

- Arrow keys work in the settings dialog again, including in terminals that send them differently from most: previously the cursor in such terminals moved only with `j` and `k`. Thanks to [**@materemias**](https://github.com/materemias)
- Arrow combinations with a held modifier (Shift, Alt, Ctrl) no longer move the cursor or toggle values.
- After the context was shaken automatically, completed reads stopped hiding and expanded back into full cards. A finished turn now looks the same after a shake as it did before it.
- Returning to a saved session shows its history compact again. Restored reads previously expanded into full cards whenever the agent thought or answered between two reads of the same turn — which is almost always.
- Notices about finished background processes and jobs no longer tear the compact log apart with blank lines above and below: such a row now sits flush against its neighbours and leaves together with the rest of the routine once the step is done.
- Resuming a session no longer shows the routine of turns that already ended with an answer. Restored history used to expand into a complete log even when the chosen view removes such routine: reads, searches and commands from long-answered turns stayed on screen. Restored history now looks the way it does right after an answer in the chosen view, and the complete log stays for those who picked it.
- The quiet view no longer leaves the routine of an interrupted or failed turn on screen: its reads, searches and commands now go the same way they go after an ordinary answer. Interrupting the agent, or hitting an error, used to keep the turn's complete log on screen even though the chosen view is precisely the one without routine. Reading unfinished work back is still comfortable in the other two views, and the line with hashes for created commits stays even for an interrupted turn.
- Background-job completion notices are gone from restored history in the quiet view as well. Such a row used to be the only thing left in the middle of a removed history, because there was no telling which turn owned it; it now follows the chosen view like everything else.

### Added

- A new `alt+c` shortcut cycles the display: compact, live, clear, plugin off, and back to compact. No need to open the settings dialog, and each press prints one line naming what will apply. A switch takes effect from the start of the agent's next piece of work, and turning the plugin off keeps the last chosen view. The chord itself can be changed in settings to any free combination; the new one starts working after restarting OMP.

### Changed

- `/vibe` mode is more compact: instead of already-killed or idle subagents, only active ones are shown. Each session takes one or two short rows — state, name, how many turns are done, how long the current one is running, which model, and what the session is doing right now.
- The compact view of parallel worker sessions in `/vibe` mode became a separate toggle. It is on by default; turning it off brings those sessions back as stock OMP cards.
- The process-completion message is now shown by OMP itself — the plugin no longer draws that row.
- A call to an external device no longer looks like a file write: the row names the device itself and the operation it performs, and such calls are no longer counted as file changes.
- The quiet view now keeps the line with hashes for created commits after the answer, when showing Git is enabled. Created commits are the one thing this view no longer hides: without that line the log would claim nothing happened where history changed. Git actions during the work stay hidden, so do file changes, and disabling Git removes the line as well.

### Verified

- The plugin targets current OMP: pinned host is **18.0.3**, support for older versions is dropped, and the minimum supported version is **18.0.1**.
- The plugin moved to the new OMP 18.0.1. That release rewrote the transcript internals: rows retire into immutable history in batches, and every block now carries an explicit state. A build made for 18.0.0 simply does not recognize the transcript on 18.0.1 and silently hands the whole output to the native interface — which is why the minimum version moves with the pin. After the move, the compact view, the quiet view, restored history and background-job notices all work again on live OMP 18.0.1.
- The plugin is verified on OMP 18.0.3. That release changed nothing the plugin holds on to: the transcript stayed as it was, and the tool card only learned not to squeeze itself where its content is already short. The compact view, the quiet view, restored history and a live turn were all checked on live OMP 18.0.3.

## 1.1.3 — 22 August 2026

### Fixed

- Process-launch cards in hub (🚀 Launch — start and logs of supervised processes) now collapse to a short row instead of a large native frame.
- Actions started by the same message next to such cards no longer stay large.
- Bash commands that OMP shows in a frame also collapse to a short row instead of hanging as a large card for the whole script run.
- When a launched process finishes, that is shown by its own quiet row.

## 1.1.2 — 21 August 2026

### Fixed

- After resuming a session (`omp -c` / resume), history with reads of internal links such as `skill://` and `agent://` stays as short rows again instead of empty or huge native cards.
- When the agent starts several bash commands almost at once, they collapse to short rows too instead of staying large cards for the whole turn.

### Verified

- Pinned development/release-gate host is stock OMP **17.4.0**; the public `engines.omp` floor remains **>=17.2.12**.

## 1.1.1 — 20 August 2026

### Fixed

- write/edit tools show as a short row without waiting for the model to finish working on the file: edits and writes collapse while arguments are still streaming, not only after completion. The large write/edit card no longer stays on screen until the call ends.

## 1.1.0 — 19 August 2026

### Fixed

- Restored compact presentation after committed `/tree` and `/branch` navigation (session_tree / session_branch restore).
- LLM compaction and collapsed-transcript rebuild keep history compact instead of expanding it back to the native view.
- When `/shake` clears tool output from the context and redraws file-read cards, those fragments no longer stay native — the plugin wraps them back into the compact view.
- Safer changed-line counter. Previously the plugin had to read the file before the model started rewriting it, which was risky. That is no longer required, and for privacy the plugin does not count lines of files outside the working directory.
- Extra protection of the plugin config against overwrite conflicts: if a settings save fails, the screen and the file are not left half-old and half-new, and repeated saves in a row no longer interfere with each other.
- A malformed settings file is no longer silently overwritten with defaults on save.
- The `/compact-settings` menu is easier to use: the selected row does not jump, and nonsense cannot be pasted into a number field.
- Once the plugin has determined that it cannot attach to this OMP version, a simple toggle in settings no longer makes it retry over and over: the plain OMP view stays until a new session.
- Message identity in RunStats (responseId / provider / model / digest) — the statistics row at the end of a turn lies less often when assistant replies resemble each other.
- The "still thinking" spinner does not spin for nothing when there is nothing left to wait for.
- Session switches, incomplete startup, and late "the action did finish after all" events are handled more calmly.
- Null-prototype tool registries; mutation row width fit; warn-once on audit and decorative failures.

### Extended to keep up with OMP

- Compact one-liners: rule injects, todo reminders, user `!bash`/`$python`, skill, late diagnostics — all of these are now brought to the compact form.
- Pinned development/release-gate host: stock OMP **17.3.8** (the public `engines.omp >=17.2.12` floor is unchanged).

### Minor changes

- The Russian README is the repository default; the English one lives at `README.en.md`.
- `noUncheckedIndexedAccess` enabled; small shared helpers extracted.
- ARCHITECTURE documents the measured `#states` memory retention.
- Release notes rewritten in two languages.
- If the OMP screen turns out to be completely unfamiliar, the plugin falls back to the plain OMP view on its own.

### Verified

- Stock OMP 17.3.8 gate: **1175** tests, **0** failures, **6546** assertions across **28** files.
- TypeScript + Biome lint and format + Marketplace metadata sync.

## 1.0.4 — 17 August 2026

### Fixed

- auto-shake behavior is safer for sessions with many background processes and scripts: it does not fire while a turn is still closing.
- Counting file changes no longer stalls the screen on unusual or overly long paths.
- Very long action labels are truncated more carefully, without breaking rare characters.

### Changed

- When the agent deletes a file, it is a separate red row rather than "an edit that added nothing". When the number of removed lines can be counted honestly, the figure is red and exact.
- A file deletion whose changed-line count cannot be determined is now kept in the log as a `delete` row without stats instead of being hidden entirely: an unknown number is never invented, but it stays visible which file was removed.
- Tools are recognized by a common pattern, which widens version support.

## 1.0.3 — 14 August 2026

### Fixed

- Automatic shake runs only after the audit-evidence collection completes successfully. On a failed or interrupted collection (barrier timeout, session switch, or shutdown) the shake is skipped instead of removing tool results that have not reached the model yet.
- If a task failed or was interrupted, its rows no longer hang forever: they are brought to the compact view when the next task finishes successfully.
- Echoes of a previous turn no longer spoil the next one: the compact view does not break into huge cards without reason.
- Fixed an issue where background bash scripts and similar tools could make the plugin think a new task had started. Late results that arrive after statistics are computed and the task is considered finished no longer count as the start of a new task and no longer break statistics.
- The settings dialog keeps the focused row visible on short terminals: it reads the live terminal height from the host TUI passed to `ui.custom` and renders the settings window correctly.
- Fixed an issue where sequential saves from two different sessions on one machine broke the plugin config.
- If the plugin settings file failed to save, the related OMP toggles are restored as they were: the menu and reality do not diverge.
- Malformed settings are not silently overwritten with defaults on save.
- Improvements and fixes in the code, in Git command recognition, and in tool call recognition: Git rows look cleaner — no duplicate error icon, short Git service flags are recognized too, and a commit without a subject still shows its hash.

### Changed

- Extra fields in the settings file that this version does not know yet are not dropped on save — so nothing you or a newer version put there gets lost.

## 1.0.2 — 13 August 2026

### Fixed

- Fixed an issue where, in long sessions after compaction, the plugin could lose track of a logical run, stop reporting statistics, and switch tool output back to the native view.

### Added

- The `browser`, `computer`, `resolve`, and `reject` tools render as compact one-line rows, while `ask` keeps the native interactive surface.
- Pinned development/release host updated to stock OMP 17.3.1, keeping public compatibility with OMP `>=17.2.12`.

## 1.0.1 — 12 August 2026

Public release polish. This patch release does not change plugin behavior; it tightens the public repository, release metadata, documentation, and privacy.

### Changed

- Added before/after GIF demonstrations to both READMEs, with links to the original MP4 recordings.
- Normalized all 11 replay fixture/golden pairs: removed raw session provenance, machine paths, timestamps, internal namespaces, worker labels, and long tool-call IDs.
- Replay regeneration now requires an external untracked `OMP_REPLAY_MANIFEST`.
- Corrected architecture bounds, extension examples, upgrade instructions, and contributor verification guidance.
- Enabled `noUnusedLocals` and strengthened repository-layout and release-metadata contracts.

### Verified

- Strict TypeScript and Biome checks.
- README and documentation link checks.
- Package payload and Marketplace dry-run checks.

## 1.0.0 — 12 August 2026

Initial public release.

### Why this plugin

During a task OMP shows many large cards: reads, searches, commands, edits. After a few steps it is hard to find what matters. omp-compact changes presentation only: tool execution stays native, while tool activity in the terminal becomes easier to scan.

### Highlights

- Three presentation modes:
  - **live** (default) — after a successful reply it removes the noise and keeps the essentials: file edits, a commit summary, and optionally statistics;
  - **compact** — the whole short trail stays on screen;
  - **clear** — almost nothing but the reply, as quiet as possible.
- Important things stay visible: rows about file changes and Git remain in the log permanently — unless `clear` mode is on.
- Terminal statistics show time and token spend per task separately.
- Optional context cleanup via auto-shake: after the context passes a threshold of N tokens, or after every task.
- The plugin does not change *what* the agent is allowed to do — only *how* it looks.
- There is a `/compact-settings` menu.
- Same-session restoration after `/tree` and `/shake`, without restarting OMP.
- Fail-open to the native view for unknown, interactive, expanded, and incompatible TUI surfaces: the session must not crash because of the plugin.

### Compatibility

- OMP **17.2.12 and later**.
- The first release was verified on OMP 17.2.12.

### Defaults

- Threshold for the optional auto-`/shake`: **120,000** (context-size units in settings). **0** — after every eligible turn.

---

## Version comparison links

- [Unreleased ← 1.2.5](https://github.com/arksdev/omp-compact/compare/v1.2.5...HEAD)
- [1.2.5 ← 1.2.4](https://github.com/arksdev/omp-compact/compare/v1.2.4...v1.2.5)
- [1.2.4 ← 1.2.3](https://github.com/arksdev/omp-compact/compare/v1.2.3...v1.2.4)
- [1.2.3 ← 1.2.2](https://github.com/arksdev/omp-compact/compare/v1.2.2...v1.2.3)
- [1.2.2 ← 1.2.1](https://github.com/arksdev/omp-compact/compare/v1.2.1...v1.2.2)
- [1.2.1 ← 1.2.0](https://github.com/arksdev/omp-compact/compare/v1.2.0...v1.2.1)
- [1.2.0 ← 1.1.3](https://github.com/arksdev/omp-compact/compare/v1.1.3...v1.2.0)
- [1.1.3 ← 1.1.2](https://github.com/arksdev/omp-compact/compare/v1.1.2...v1.1.3)
- [1.1.2 ← 1.1.1](https://github.com/arksdev/omp-compact/compare/v1.1.1...v1.1.2)
- [1.1.1 ← 1.1.0](https://github.com/arksdev/omp-compact/compare/v1.1.0...v1.1.1)
- [1.1.0 ← 1.0.4](https://github.com/arksdev/omp-compact/compare/v1.0.4...v1.1.0)
- [1.0.4 ← 1.0.3](https://github.com/arksdev/omp-compact/compare/v1.0.3...v1.0.4)
- [1.0.3 ← 1.0.2](https://github.com/arksdev/omp-compact/compare/v1.0.2...v1.0.3)
- [1.0.2 ← 1.0.1](https://github.com/arksdev/omp-compact/compare/v1.0.1...v1.0.2)
- [1.0.1 ← 1.0.0](https://github.com/arksdev/omp-compact/compare/v1.0.0...v1.0.1)
- [1.0.0](https://github.com/arksdev/omp-compact/releases/tag/v1.0.0)
