# Last Orbit — The Echo Protocol / Cinematic Edition

Ти си Рин. На борда на Orpheus има само един човек, но се чуват два сигнала за помощ. Възстанови захранването, поправи навигацията и изстреляй спасителната капсула. Часовникът измерва времето за бягство, няма краен срок.

## Стартиране

Разархивирай целия проект. Във VS Code отвори папката, съдържаща design, logic и vendor. С разширението Live Server избери десен бутон върху design/index.html → Open with Live Server. Използвай настолен браузър с WebGL 2 и включено графично ускорение. Не отваряй HTML директно през file://, защото кодът използва ES модули. Няма npm инсталация или външни заявки.

Settings променя звука, яркостта, чувствителността, посоката по Y и мерника. Избери Save settings и Return to Last Orbit. Само настройките остават след презареждане.

## Управление

- Begin mission започва играта. WASD движи играча. Мишката завърта камерата. Esc освобождава курсора. Без Pointer Lock влачи с мишка или завъртай хоризонтално със стрелките.
- Walk straight to the monitor under the window and press E. Move the cursor to Crew log and click. All puzzles are desktop apps. Click locked apps to see prerequisites.
- Desktop or Esc returns to the app grid. Mission notes shows clues. Leave computer returns to the cabin. Press P in the cabin to pause or restart.
- При затруднение виж текущата цел горе вляво и събраните записи с I. Играта е на английски.

## Код и технологии

- design/index.html и style.css изграждат интерфейса над WebGL платното. settings.html, settings.css и logic/settings.js управляват настройките.
- logic/scene.js изгражда стаята, обзавеждането, планетата и осветлението с Three.js r170. Моделите са от геометрични примитиви, надписите са CanvasTexture, а планетата използва GLSL. Локалната библиотека и MIT лицензът са във vendor. Звуковите сигнали се синтезират с Web Audio API. Няма външни модели, музика или снимки.
- logic/main.js съдържа управлението, интерфейса, събитията и задачите. ChatGPT/Codex бе използван за разработване на концепцията, кода, проверките и това описание.

## Как работи играта

requestAnimationFrame извиква frame. Set keys пази натиснатите клавиши. Векторът се нормализира за еднаква диагонална скорост, завърта се според камерата и се умножава по времето между кадрите. walk проверява X и Z поотделно спрямо стените и разширените правоъгълници на мебелите. Така се плъзгаме покрай препятствията. look ограничава вертикалния ъгъл. Raycaster търси най-близкия обект по посока на мерника до 2.85 единици и намира идентификатора на родителската група.

mode отделя свободното движение от интерфейса. state пази флаговете за напредък, честотата, плочките и позицията на плъзгача. solve маркира успех и променя лампата на станцията. tasks задава реда на подсказките. Някои задачи след захранването са независими. ready проверява всички задължителни флагове при достъп до капсулата и отново при изпращане на кода.

## DOM събития в logic/main.js и logic/scene.js

| Категория | Събитие | Реална употреба |
|---|---|---|
| Клавиатура | keydown | движение, E, I, P, Esc |
| Клавиатура | keyup | спиране на движението |
| Мишка | mousedown | начало на оглеждане чрез влачене |
| Мишка | mousemove | промяна на хоризонталния и вертикалния ъгъл |
| Мишка | mouseup | край на влаченето |
| Мишка | click | обекти, бутони и Shift + клик за предпазителя |
| Мишка | dblclick | отваряне на инструменти |
| Мишка | contextmenu | вентилация с десен клик |
| Колелце | wheel | настройка на MHz |
| Показалец | pointerover | започва сканиране на картата |
| Показалец | pointerout | прекъсва сканиране или помпане |
| Показалец | pointerdown | задържане на помпата или захващане на плъзгача |
| Показалец | pointermove | измерване на позицията в канала за сигнала |
| Показалец | pointerup | прекратява ранно отпусната помпа |
| Показалец | pointercancel | отменя прекъснато натискане |
| Формуляр | input | премахва нецифрови знаци и брои цифри |
| Формуляр | submit | проверка на сейфа и капсулата без презареждане |
| Прозорец | resize | преизчислява проекцията и размера на платното |
| Прозорец | blur | пауза при движение и прекъсване на задържане |
| Документ | pointerlockchange | подсказва резервното управление при освобождаване |

### Демонстрация пред класа

Отвори DevTools → Console и включи Verbose за console.debug. Натисни число от пъзела. При capturing събитието преминава отвън навътре през overlay към span в бутона. Слушателят с true отчита клика и пуска звук. При bubbling събитието се връща нагоре до panel. target е натиснатият елемент, currentTarget е контейнерът със слушателя. closest('button') открива бутона, а dataset.action посочва операцията. Това е делегиране. Един слушател работи и след подмяна на плочките. stopPropagation спира връщането до фона. При работа с компютъра клик върху фона не затваря приложението. preventDefault отменя стандартното меню на вентила, скрола върху честотата и презареждането на формуляр.

За кратка промяна на живо в main.js замени dt*3 в step с dt*4 за по-бързо движение. За да демонстрираш проверката на състоянието, първо отиди до капсулата без ключ.

## Решения за демонстрация — съдържат спойлери

1. 01 LOG дава инструкциите. На 02 TOOLS кликни два пъти върху Latch. На 03 POWER от началното положение натисни 1 и 3. Когато четирите лампи светят, задръж Shift и кликни Insert fuse.
2. На 04 RADIO превърти над числото до 126 MHz или използвай + и −. Decode дава 47.
3. На 05 MAP задръж показалеца върху Unknown sector за две секунди. Получаваш 26 и маршрута звезда, луна, слънце. На 06 AIR използвай десен клик върху Valve.
4. На 07 SAFE въведи 4726. Ключът носи цифра 8. На 08 SOS въведи три точки, три тирета и три точки, за да получиш 3. На 09 FUEL прехвърли горивото A → B, B → C, C → A, B → C, A → B, B → C и C → A. При 4/4/0 задръж помпата две секунди за 5.
5. Grid → 2, 6, 3, 2, 5, 8. Uplink → drag to green and lock. Terminal → type `document.getElementById("echo")` and click Run. Desktop → Memory → choose a payload. Navigation → Star, Moon, Sun.
6. Launch PIN → 8357 → Verify → Leave computer. Turn around, approach Pod 01, press E and click Launch pod.

## Графично издание

В logic/orbit.js universe създава звездите, мъглявината, газовия гигант и пръстените с процедурни шейдъри. cinematic управлява отделната камера и триизмерния модел на капсулата в началото и при изстрелването. При успешен код капсулата ускорява в продължение на 3.3 секунди. В logic/scene.js светлинните ореоли и сенките са полупрозрачни градиенти. Статичните детайли с общ материал и родител се групират с InstancedMesh. Светлините за напредъка са отделни, за да могат да сменят цвета си. Индикаторът SYSTEMS показва броя изпълнени условия от общо 15.

## The Echo Protocol • additions for the project defence

The game now has four chapters. Open the mission log with I to reread decoded transmissions. The choice in the memory bay lasts until the run ends. Replay from the title to try the other ending.

- **logic/echo.js** holds the relay and fuel panels, the radio waveform, the terminal and the two endings. Relays flip adjacent switches. Fuel transfers use the smaller of the source volume and the free capacity at the destination. The total stays at 8 litres. Both puzzles preserve their state when the panel closes.
- **DOM challenge.** The player enters a single call in a form. The submit listener prevents a reload. The lookup helper checks the command and performs the one supported DOM operation. It returns an element, and setting its hidden property to false reveals the message. The input is never executed as arbitrary JavaScript. Show the difference in class by trying the wrong ID first.
- **logic/surfaces.js** paints metal textures with Canvas 2D and builds a reflection map. A directional light casts cached shadows from the bunks, cargo and equipment. Repairing the main breaker restores warm overhead lights. Launch clearance changes the small indicator above the pod hatch. The sound motif returns at the end with different final notes for each choice.
- **What to demonstrate.** Compare cabin lighting before and after the repair. Try the locked pod before solving the terminal. Finish the sequence and show the mission report. The choice changes the story, while the launch code stays the same.


## Classic cabin

Only the flight computer and escape hatch respond to E. The bunks, canvas bags and cylinders are scenery with collision bounds. All 15 applications, including the terminal and PIN entry, are on the same desktop. Use the mouse to open the highlighted applications. Grey keys show their prerequisites when clicked. Return to the app grid with Desktop. After clearance, choose Leave computer and turn around to board.

The cabin uses RoundedBoxGeometry from Three.js r170 for the monitor housing, upholstery and equipment. Its import points to the bundled local module. The Three.js licence is in vendor/LICENSE.

## How the graphics work

- `logic/workshop.js` draws the flight computer display, keyboard, stitched fabric and mission badges with Canvas 2D. Three.js wraps the drawings around the cabin objects. Walk up to the monitor to see the curved glass and the individual keys.
- `logic/optics.js` uses the camera depth image to estimate where nearby surfaces block light. Look at the shadows under the desk and around the equipment. The game uses direct rendering if the browser lacks floating-point render targets.
- `logic/orbit.js` creates the moon, cloud bands and ring shadows. The launch camera shows the capsule receding as its motor fires. The paint, vents and cooling rings are visible from the title screen.
- `design/film.css` styles the title, instruments and terminal. The star map, maintenance latch and air valve use local SVG drawings inside their original buttons, so the controls stay the same.
