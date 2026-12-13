let lang = "ru",
  dark = false;
try {
  if (["ru", "en", "uz"].includes(localStorage.swLang))
    lang = localStorage.swLang;
  dark = localStorage.swTheme === "dark";
} catch {}
const words = `
Тренировка|Practice|Mashq
Изучение карты|Explore the map|Xaritani o‘rganish
Изучение|Explore|O‘rganish
Статистика|Statistics|Statistika
Штаты США|US states|AQSH shtatlari
Карта США|US map|AQSH xaritasi
Штаты|States|Shtatlar
Настройки|Settings|Sozlamalar
На весь экран|Full screen|To‘liq ekran
Закрыть|Close|Yopish
Язык|Language|Til
Светлая тема|Light theme|Yorug‘ mavzu
Тёмная тема|Dark theme|Tungi mavzu
Найди штат на карте|Find the state on the map|Xaritadan shtatni top
По аббревиатуре|By abbreviation|Qisqartma bo‘yicha
Найди штат по коду|Find the state by code|Kod bo‘yicha shtatni top
Ввод аббревиатур|Type abbreviations|Qisqartmalarni yozish
Введи две буквы|Type two letters|Ikki harfni yoz
Названия штатов|State names|Shtat nomlari
Введи название по коду|Type the name for the code|Kodga mos nomni yoz
Похожие коды|Similar codes|O‘xshash kodlar
Различай похожие аббревиатуры|Tell similar codes apart|O‘xshash kodlarni farqla
Штат и город|State and city|Shtat va shahar
Найди штат и введи город|Find the state and type the city|Shtatni top va shaharni yoz
Выбор города|City quiz|Shaharni tanlash
Найди штат и выбери город из четырёх|Find the state and choose one of four cities|Shtatni top va to‘rtta shahardan birini tanla
Ввод городов|Type cities|Shaharlarni yozish
Введи город выделенного штата|Type the city of the highlighted state|Ajratilgan shtat shahrini yoz
По городу|By city|Shahar bo‘yicha
Найди штат по городу|Find the state by city|Shahar bo‘yicha shtatni top
Часовые пояса|Time zones|Vaqt mintaqalari
Выбери часовой пояс города|Choose the city’s time zone|Shaharning vaqt mintaqasini tanla
Настрой сочетание навыков|Combine skills in one round|Mashqlarni birlashtir
Работа над ошибками|Review mistakes|Xatolar ustida ishlash
Повтори сложные задания|Retry difficult questions|Qiyin savollarni takrorla
Расположение|Location|Joylashuv
Штат по коду|State by code|Kod bo‘yicha shtat
Аббревиатура|Abbreviation|Qisqartma
Название|Name|Nom
Крупнейший город|Largest city|Eng katta shahar
Штат по городу|State by city|Shahar bo‘yicha shtat
Часовой пояс|Time zone|Vaqt mintaqasi
Режим тренировки|Practice mode|Mashq turi
Свободное изучение|Explore freely|Erkin o‘rganish
Ошибок пока нет|No mistakes yet|Hozircha xato yo‘q
Здесь появятся задания с ошибками, пропусками и подсказками.|Missed, skipped and assisted questions appear here.|Xato qilingan, o‘tkazilgan va yordam olingan savollar shu yerda chiqadi.
Начать новый раунд|Start a new round|Yangi bosqichni boshlash
Завершённые ответы уже сохранены. Текущий раунд прервётся.|Your answers are saved. This round will end.|Javoblaring saqlandi. Joriy bosqich yakunlanadi.
Начать заново|Restart|Qayta boshlash
Начать|Start|Boshlash
Этапы задания|Question steps|Savol bosqichlari
Группа кодов|Code group|Kodlar guruhi
Все группы|All groups|Barcha guruhlar
Часто путаю|My mix-ups|Ko‘p adashtiraman
Количество вопросов|Questions|Savollar soni
Таймер|Timer|Taymer
Подсказки|Hints|Yordam
Города взяты из тетради. Часовой пояс указан для города. В коротких списках вопросы не повторяются.|Cities come from the notebook. Time zones refer to cities. Short lists have no repeats.|Shaharlar daftardan olingan. Vaqt mintaqasi shaharga tegishli. Qisqa ro‘yxatlarda savollar takrorlanmaydi.
Выбери хотя бы один этап|Select at least one step|Kamida bitta bosqichni tanla
Сначала нужно накопить ошибки в выборе штатов или вводе кодов.|First, practise finding states or entering codes to identify mix-ups.|Avval shtat yoki kod tanlashda qaysi juftliklarni adashtirishingni aniqlaymiz.
Введи аббревиатуру|Type the abbreviation|Qisqartmani yoz
Введи название штата|Type the state name|Shtat nomini yoz
Введи крупнейший город|Type the largest city|Eng katta shaharni yoz
Выбери крупнейший город|Choose the largest city|Eng katta shaharni tanla
Выбери часовой пояс|Choose the time zone|Vaqt mintaqasini tanla
Город по записям в тетради|City in the notebook|Daftardagi shahar
Правильный ответ|Correct answer|To‘g‘ri javob
Дальше|Next|Keyingi
Код|Code|Kod
Название на английском|Name in English|Inglizcha nomi
Город на английском|City in English|Inglizcha shahar nomi
Ответить|Submit|Javob berish
Найди оба штата в любом порядке|Find both states in either order|Ikkala shtatni istalgan tartibda top
Найди второй штат|Find the other state|Ikkinchi shtatni top
Подойдёт любой из двух штатов|Either state is accepted|Ikki shtatdan biri mos keladi
Штат выделен на карте|The state is highlighted|Shtat xaritada ajratilgan
букв и пробелов|characters including spaces|belgi, bo‘shliqlar bilan
Вопрос|Question|Savol
 из | of | /\x20
Пауза|Pause|Pauza
Этап|Step|Qadam
Точность|Accuracy|Aniqlik
Время|Time|Vaqt
Подсказка|Hint|Yordam
Пропустить|Skip|O‘tkazish
Продолжить|Continue|Davom etish
Этот штат уже найден|Already found|Bu shtat topilgan
Опечатка. Написание —|Typo. Correct spelling —|Imloviy xato. To‘g‘ri yozilishi —
Это |That’s |Bu\x20
Попробуй ещё|Try again|Yana urinib ko‘r
 раз||\x20
Повторим это задание в работе над ошибками|Saved for review|Takrorlash uchun saqlandi
Опечаток —|Typos —|Imloviy xatolar —
Раунд завершён|Round complete|Bosqich tugadi
Ещё раз|Play again|Yana bir marta
Повторить ошибки|Review mistakes|Xatolarni takrorlash
Все режимы|All modes|Barcha mashqlar
Завершённые раунды|Completed rounds|Tugallangan bosqichlar
Среднее время на ответ —|Average response time —|O‘rtacha javob vaqti —
 с.| s.| soniya.
Правильные ответы с опечаткой учитываются отдельно.|Correct answers with typos are also tracked separately.|Imloviy xatoli to‘g‘ri javoblar alohida hisoblanadi.
Личные рекорды|Personal bests|Shaxsiy rekordlar
Заверши первую тренировку для записи рекорда.|Complete a round to set a record.|Rekord uchun birinchi mashqni tugat.
Часто путаешь|Common mix-ups|Ko‘p adashtirilganlar
Нет перепутанных пар.|No mix-ups yet.|Adashtirilgan juftliklar yo‘q.
Освоение штатов|State mastery|Shtatlarni o‘zlashtirish
Все ответы, начиная с самых сложных штатов. Для повторения —|Hardest states first. To review —|Avval eng qiyin shtatlar. Takrorlash uchun —
заданий.|questions.|ta savol.
История|History|Tarix
Штат|State|Shtat
Выбери любой штат на карте|Select a state on the map|Xaritadan istalgan shtatni tanla
Город|City|Shahar
Города по записям из тетради. Часовой пояс относится к городу.|Cities from the notebook. Time zones refer to cities.|Shaharlar daftardan olingan. Vaqt mintaqasi shaharga tegishli.
По оценке Census за 2025 год Huntsville больше Birmingham.|The 2025 Census estimates put Huntsville ahead of Birmingham.|2025-yilgi Census hisobiga ko‘ra Huntsville Birminghamdan kattaroq.
Тренироваться|Practise|Mashq qilish
Выбери штат, чтобы увидеть город|Select a state to see its city|Shaharni ko‘rish uchun shtatni tanla
С первого раза|First try|Birinchi
Со второго|Second try|Ikkinchi
С третьего|Third try|Uchinchi
С помощью|Assisted|Yordam bilan
Размыть карту|Blur map|Xaritani xiralashtirish
Показать карту|Show map|Xaritani ko‘rsatish
Приблизить|Zoom in|Kattalashtirish
Отдалить|Zoom out|Kichraytirish
Сбросить масштаб|Reset zoom|Asl o‘lcham
Хранилище недоступно|Storage unavailable|Xotira mavjud emas
Прогресс сохраняется только до закрытия страницы|Progress lasts only until this page closes|Natijalar sahifa yopilguncha saqlanadi
`
  .trim()
  .split("\n")
  .map((row) => row.split("|"));
const lex = new Map(words.map(([ru, ...rest]) => [ru, rest]));
lex.set("из ", ["of ", "/ "]);
const rx = new RegExp(
  [...lex.keys()]
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replaceAll(".", "\\."))
    .join("|"),
  "g",
);
function tr(text) {
  return lang === "ru"
    ? text
    : text.replace(rx, (k) => lex.get(k)[lang === "en" ? 0 : 1]);
}
function preferences() {
  return (
    `<span class="language-picker"><select aria-label="Язык" id="language">${["ru", "en", "uz"].map((k) => '<option value="' + k + '" ' + (lang === k ? "selected" : "") + ">" + k.toUpperCase() + "</option>").join("")}</select>${icon("chevron-down")}</span>` +
    btn(
      "",
      dark ? "sun" : "moon",
      "toggleTheme",
      "box",
      dark ? "Светлая тема" : "Тёмная тема",
    )
  );
}
function changeLang(next) {
  lang = next;
  try {
    localStorage.swLang = lang;
  } catch {}
  const draft = $("answer")?.value;
  document.documentElement.lang = lang;
  document.title = tr("Statewise · Штаты США");
  $("map").setAttribute("aria-label", tr("Карта США"));
  drawZoom();
  showPage(page);
  if (draft && $("answer")) $("answer").value = draft;
}
function toggleTheme() {
  dark = !dark;
  try {
    localStorage.swTheme = dark ? "dark" : "light";
  } catch {}
  document.documentElement.classList.toggle("dark", dark);
  drawActions();
}
document.documentElement.classList.toggle("dark", dark);
