import { defineMessages, type Text } from ".";

export const homeMessages = defineMessages({
    metaTitle: [
        "Обробка фото й інструменти для коду онлайн",
        "Free image and code tools, no uploads",
        "Обработка фото и инструменты для кода онлайн",
    ],
    metaDescription: [
        "Стискайте й обрізайте фото, видаляйте фон, форматуйте JSON, стискайте CSS і робіть favicon. Безкоштовно, без реєстрації: файли лишаються на вашому пристрої.",
        "Compress, crop and convert images, remove backgrounds, format JSON, minify CSS and make a favicon. Free, no sign-up, and your files never leave your device.",
        "Сжимайте и обрезайте фото, удаляйте фон, форматируйте JSON, сжимайте CSS и делайте favicon. Бесплатно, без регистрации: файлы остаются у вас на устройстве.",
    ],

    imageTools: ["Зображення", "Image tools", "Изображения"],
    codeTools: ["Код", "Code tools", "Код"],
    how: ["Як це працює", "How it works", "Как это работает"],
    faq: ["Запитання", "FAQ", "Вопросы"],
    openApp: ["Відкрити", "Open app", "Открыть"],

    title: [
        "Обробляйте зображення й код просто в браузері",
        "Image and code tools that never upload your files",
        "Обрабатывайте изображения и код прямо в браузере",
    ],
    intro: [
        "Стисніть фото, змініть розмір, приберіть фон. Приведіть до ладу JSON, скоротіть CSS, збережіть SVG як PNG. Усе відбувається на вашому пристрої, на сервер нічого не йде.",
        "Compress a photo, change its size, remove the background. Tidy up JSON, minify CSS, save an SVG as PNG. It all happens on your own device.",
        "Сожмите фото, измените размер, уберите фон. Приведите в порядок JSON, сократите CSS, сохраните SVG как PNG. Всё происходит на вашем устройстве, на сервер ничего не уходит.",
    ],
    trySamples: ["Спробувати на фото", "Try with sample photos", "Попробовать на фото"],
    searchTools: ["Знайти інструмент: фон, json, webp", "Find a tool: background, json, webp", "Найти инструмент: фон, json, webp"],
    allTools: ["Усі інструменти: {n}", "All {n} tools", "Все инструменты: {n}"],
    openImages: ["Обробити зображення", "Open image tools", "Обработать изображения"],
    openCode: ["Інструменти для коду", "Code tools", "Инструменты для кода"],
    fact1: ["Без сервера", "No upload", "Без сервера"],
    fact1Hint: ["файли лишаються у вас", "your files stay with you", "файлы остаются у вас"],
    fact2: ["Без реєстрації", "No sign-up", "Без регистрации"],
    fact2Hint: ["просто відкрийте", "just open it", "просто откройте"],
    fact3: ["Цілі папки", "Whole folders", "Целые папки"],
    fact3Hint: ["результат в одному .zip", "back as a single .zip", "результат в одном .zip"],
    fact4: ["Офлайн", "Offline", "Офлайн"],
    fact4Hint: ["працює без інтернету", "works without internet", "работает без интернета"],

    drop: ["Перетягніть зображення будь-куди", "Drop images anywhere", "Перетащите изображения в любое место"],
    dropMobile: ["Виберіть зображення", "Choose images", "Выберите изображения"],
    formats: ["JPG · PNG · HEIC · WebP · можна кілька", "JPG · PNG · HEIC · WebP · one or many", "JPG · PNG · HEIC · WebP · можно несколько"],
    choose: ["Вибрати файли", "Choose files", "Выбрать файлы"],
    orPaste: ["Або вставте код", "Or paste code", "Или вставьте код"],
    orPasteHint: [
        "JSON, CSS, SVG, JWT… Потрібний інструмент відкриється сам",
        "JSON, CSS, SVG, JWT… The right tool opens by itself",
        "JSON, CSS, SVG, JWT… Нужный инструмент откроется сам",
    ],
    compareSlider: ["Порівняти до й після", "Compare before and after", "Сравнить до и после"],
    batchNote: ["{files}, пресет «Для сайту», до 1200 px", "{files}, Web preset, up to 1200 px", "{files}, пресет «Для сайта», до 1200 px"],
    photos: ["{n} фото|{n} фото|{n} фото", "{n} photo|{n} photos", "{n} фото|{n} фото|{n} фото"],
    drawNote: ["світиться!", "it glows!", "светится!"],
    examples: ["Приклади", "Examples", "Примеры"],
    youPaste: ["Ви вставляєте", "You paste", "Вы вставляете"],
    openExample: ["Відкрити цей приклад", "Open this example", "Открыть этот пример"],
    jsonNote: ["зайву кому прибрано, лапки виправлено", "stray comma and quotes fixed", "лишняя запятая убрана, кавычки исправлены"],
    jwtNote: ["токен розібрано, нікуди не надіслано", "decoded here, sent nowhere", "токен разобран и никуда не отправлен"],
    sqlNote: ["запит, який можна прочитати", "a query you can actually read", "запрос, который можно прочитать"],
    colorNote: ["чотири формати й відтінки", "four formats and shades", "четыре формата и оттенки"],
    checkTitle: ["Перевірте самі", "Check it yourself", "Проверьте сами"],
    check1: ["Відкрийте зображення в Ceratora", "Open an image in Ceratora", "Откройте изображение в Ceratora"],
    check2: ["Вимкніть інтернет", "Turn off the internet", "Отключите интернет"],
    check3: ["Обробіть і збережіть. Усе одно працює", "Process and save. It still works", "Обработайте и сохраните. Всё равно работает"],

    imagesCount: ["7 інструментів · пакетна обробка", "7 tools · batch processing", "7 инструментов · пакетная обработка"],
    imagesTitle: ["Зображення, готові до публікації", "Images ready for your site, shop or inbox", "Изображения, готовые к публикации"],
    imagesIntro: [
        "Перетягніть файли, виберіть пресет або самі задайте якість, розмір і формат. Результат видно ще до збереження, а завантажити можна все одразу.",
        "Drop your files and pick a preset, or set the quality, size and format yourself. You see the result before saving it, and everything downloads at once.",
        "Перетащите файлы, выберите пресет или сами задайте качество, размер и формат. Результат видно ещё до сохранения, а скачать можно всё сразу.",
    ],
    screenshotImages: ["Екран обробки зображень", "The Image tools screen", "Экран обработки изображений"],

    codeCount: ["{n} інструментів · швидка вставка", "{n} tools · smart paste", "{n} инструментов · быстрая вставка"],
    codeTitle: ["Інструменти, яким можна довірити токен", "Dev tools you can trust with a token", "Инструменты, которым можно доверить токен"],
    codeIntro: [
        "Токени, стилі й відповіді API обробляються на вашому комп’ютері й не потрапляють у чужі логи. Вставте текст, а Ceratora сама відкриє потрібний інструмент.",
        "Tokens, stylesheets and API responses are handled on your computer and never end up in someone else’s logs. Paste your text and Ceratora opens the right tool.",
        "Токены, стили и ответы API обрабатываются на вашем компьютере и не попадают в чужие логи. Вставьте текст, а Ceratora сама откроет нужный инструмент.",
    ],

    howCount: ["3 кроки", "3 steps", "3 шага"],
    howTitle: ["Файли не виходять за межі вкладки", "Your files never leave this browser tab", "Файлы не покидают вкладку"],
    howIntro: [
        "Ми не бачимо, що ви відкриваєте: сервера для файлів просто немає. Усю роботу виконує ваш пристрій, тому все працює навіть без інтернету.",
        "We never see what you open, because there is no server for your files. Your own device does all the work, so the tools keep running even offline.",
        "Мы не видим, что вы открываете: сервера для файлов просто нет. Всю работу делает ваше устройство, поэтому всё работает даже без интернета.",
    ],
    device: ["Ваш пристрій · ця вкладка", "Your device · this tab", "Ваше устройство · эта вкладка"],
    step1: ["Перетягніть або вставте", "Drop or paste", "Перетащите или вставьте"],
    step1Hint: ["Зображення, папку чи код", "Images, a folder or a piece of code", "Изображения, папку или код"],
    step2: ["Обробка на пристрої", "Processed on your device", "Обработка на устройстве"],
    step2Hint: ["WebAssembly і Web Workers", "WebAssembly and Web Workers", "WebAssembly и Web Workers"],
    step3: ["Збережіть результат", "Save the result", "Сохраните результат"],
    step3Hint: ["Файлом або архівом .zip", "As a file or a .zip", "Файлом или архивом .zip"],
    servers: ["Сервери", "Servers", "Серверы"],
    serversHint: [
        "Файли сюди не потрапляють, тож витікати нічому.",
        "Your files never get here, so there is nothing to leak.",
        "Файлы сюда не попадают, так что утекать нечему.",
    ],

    install: ["Встановлення", "Install", "Установка"],
    installCount: ["PWA · офлайн", "PWA · offline", "PWA · офлайн"],
    installTitle: ["Працюйте навіть без інтернету", "Install it and work offline", "Работайте даже без интернета"],
    installIntro: [
        "Ceratora встановлюється просто з браузера, без магазину застосунків. Матиме власну іконку й вікно та працюватиме навіть без мережі.",
        "Install Ceratora straight from the browser, no app store needed. It gets its own icon and window and works even without a connection.",
        "Ceratora устанавливается прямо из браузера, без магазина приложений. У неё будет своя иконка и окно, и работать она сможет даже без сети.",
    ],
    pwa1: ["Працює офлайн", "Works offline", "Работает офлайн"],
    pwa1Hint: ["Достатньо один раз відкрити з інтернетом", "Open it once with internet and you’re set", "Достаточно один раз открыть с интернетом"],
    pwa2: ["Окреме вікно", "Its own window", "Отдельное окно"],
    pwa2Hint: [
        "Та іконка на панелі завдань чи головному екрані",
        "And an icon in the dock, taskbar or on the home screen",
        "И иконка на панели задач или главном экране",
    ],
    pwa3: ["Відкриває файли з комп’ютера", "Opens files from your computer", "Открывает файлы с компьютера"],
    pwa3Hint: [
        "Клацніть файл правою кнопкою → «Відкрити за допомогою»",
        "Right-click a file → Open with",
        "Щёлкните файл правой кнопкой → «Открыть с помощью»",
    ],
    pwa4: ["Оновлюється одним натисканням", "Updates in one click", "Обновляется одним нажатием"],
    pwa4Hint: ["Про нову версію скаже сама", "It tells you when a new version is out", "О новой версии сообщит сама"],
    installApp: ["Встановити", "Install app", "Установить"],
    installed: ["Уже встановлено", "Already installed", "Уже установлено"],
    installNote: [
        "Chrome, Edge: іконка встановлення в адресному рядку. iPhone: «Поширити» → «На Початковий екран».",
        "Chrome, Edge: the install icon in the address bar. iPhone: Share → Add to Home Screen.",
        "Chrome, Edge: иконка установки в адресной строке. iPhone: «Поделиться» → «На экран „Домой“».",
    ],
    offlineChip: ["Інструменти працюють", "Tools still work", "Инструменты работают"],

    compare: ["Порівняння", "Comparison", "Сравнение"],
    compareCount: ["Із сервером і без", "With and without a server", "С сервером и без"],
    compareTitle: ["Чому не звичайний онлайн-конвертер?", "Why not a regular online converter?", "Почему не обычный онлайн-конвертер?"],
    compareIntro: [
        "Звичайному конвертеру файл спершу треба надіслати на сервер, а потім чекати на результат. Тут надсилати нічого не потрібно: обробка йде просто у вкладці.",
        "A regular converter needs your file on its server first, and then you wait for the result. Here nothing is sent: the work is done right in the browser tab.",
        "Обычному конвертеру файл сначала нужно отправить на сервер, а потом ждать результат. Здесь отправлять ничего не нужно: обработка идёт прямо во вкладке.",
    ],
    feature: ["Що порівнюємо", "Feature", "Что сравниваем"],
    server: ["Звичайний конвертер", "Regular converter", "Обычный конвертер"],

    faqCount: ["{n} відповідей", "{n} answers", "{n} ответов"],
    faqTitle: ["Часті запитання", "Common questions", "Частые вопросы"],
    faqIntro: ["Коротко про головне.", "The short version.", "Коротко о главном."],

    ctaHint: ["Перетягніть файл у будь-яке місце сторінки", "Drop it anywhere on this page", "Перетащите файл в любое место страницы"],
    ctaTitle: ["Спробуйте на одному фото", "Try it with one image", "Попробуйте на одном фото"],
    ctaIntro: [
        "Воно одразу відкриється в редакторі й нікуди не надішлеться.",
        "It opens right in the editor and isn’t sent anywhere.",
        "Оно сразу откроется в редакторе и никуда не отправится.",
    ],
    pasteCode: ["Вставити код", "Paste code", "Вставить код"],

    footer: [
        "Інструменти для зображень і коду, які працюють просто в браузері.",
        "Private image and code tools that run in your browser.",
        "Инструменты для изображений и кода, которые работают прямо в браузере.",
    ],
    footerNote: [
        "Файли нікуди не надсилаються · Працює офлайн",
        "Nothing is uploaded · Works offline",
        "Файлы никуда не отправляются · Работает офлайн",
    ],
});

/** Rows of the comparison: what, Ceratora, a converter on a server. */
export const COMPARISON: [Text, Text, Text][] = [
    [
        ["Де обробляються файли", "Where files are processed", "Где обрабатываются файлы"],
        ["На вашому пристрої", "On your device", "На вашем устройстве"],
        ["На сервері", "On a server", "На сервере"],
    ],
    [
        ["Чекати на завантаження", "Waiting for an upload", "Ждать загрузки"],
        ["Не треба", "None", "Не нужно"],
        ["Залежить від інтернету", "Depends on your connection", "Зависит от интернета"],
    ],
    [
        ["Робота без інтернету", "Works offline", "Работа без интернета"],
        ["Так", "Yes", "Да"],
        ["Ні", "No", "Нет"],
    ],
    [
        ["Обмеження розміру й кількості", "Limits on size and number", "Ограничения размера и количества"],
        ["Лише пам’ять пристрою", "Only your device’s memory", "Только память устройства"],
        ["Які встановить сервіс", "Whatever the service sets", "Какие задаст сервис"],
    ],
    [
        ["Ціна, акаунт, водяні знаки", "Price, account, watermarks", "Цена, аккаунт, водяные знаки"],
        ["Безкоштовно, без акаунта й водяних знаків", "Free, no account, no watermarks", "Бесплатно, без аккаунта и водяных знаков"],
        ["Залежить від сервісу", "Depends on the service", "Зависит от сервиса"],
    ],
];

export const FAQ: { question: Text; answer: Text }[] = [
    {
        question: ["Мої файли кудись надсилаються?", "Are my files uploaded anywhere?", "Мои файлы куда-то отправляются?"],
        answer: [
            "Ні. Зображення й код відкриваються та обробляються у вкладці браузера. Сервера, який би їх приймав, немає, тому зберігати, видаляти чи втрачати нам нічого.",
            "No. Your images and code are opened and processed right in the browser tab. There is no server to receive them, so we have nothing to store, delete or leak.",
            "Нет. Изображения и код открываются и обрабатываются во вкладке браузера. Сервера, который бы их принимал, нет, поэтому хранить, удалять или терять нам нечего.",
        ],
    },
    {
        question: ["Це справді безкоштовно?", "Is it really free?", "Это правда бесплатно?"],
        answer: [
            "Так. Усі інструменти доступні одразу: без акаунта, водяних знаків і платних функцій.",
            "Yes. Every tool is available right away, with no account, no watermarks and no paid features.",
            "Да. Все инструменты доступны сразу: без аккаунта, водяных знаков и платных функций.",
        ],
    },
    {
        question: ["Які формати підтримуються?", "Which formats are supported?", "Какие форматы поддерживаются?"],
        answer: [
            "Зберегти можна у WebP, AVIF, PNG або JPEG, а SVG ще й як ICO. Відкрити можна JPG, PNG, HEIC з iPhone, WebP, AVIF, SVG, GIF, BMP та все інше, що розуміє ваш браузер, навіть в архіві.",
            "You can save as WebP, AVIF, PNG or JPEG, and SVG also as ICO. You can open JPG, PNG, HEIC from an iPhone, WebP, AVIF, SVG, GIF, BMP and anything else your browser can read, even inside an archive.",
            "Сохранить можно в WebP, AVIF, PNG или JPEG, а SVG ещё и как ICO. Открыть можно JPG, PNG, HEIC с iPhone, WebP, AVIF, SVG, GIF, BMP и всё остальное, что понимает ваш браузер, даже в архиве.",
        ],
    },
    {
        question: ["Як видаляється фон, якщо немає сервера?", "How is the background removed without a server?", "Как удаляется фон, если нет сервера?"],
        answer: [
            "Це робить нейромережа. Браузер один раз завантажує її, а далі запускає на вашому пристрої. Вона важить 115 або 192 МБ, тому перший раз доведеться трохи зачекати. Саме фото нікуди не надсилається.",
            "A neural network does it. Your browser downloads it once and then runs it on your device. It weighs 115 or 192 MB, so the first time takes a little patience. The photo itself is never sent anywhere.",
            "Это делает нейросеть. Браузер один раз скачивает её, а дальше запускает на вашем устройстве. Она весит 115 или 192 МБ, поэтому в первый раз придётся немного подождать. Само фото никуда не отправляется.",
        ],
    },
    {
        question: ["Чи можна обробити багато зображень за раз?", "Can I process many images at once?", "Можно ли обработать много изображений за раз?"],
        answer: [
            "Так. Перетягніть файли, цілу папку або архів, а результат заберіть одним .zip. Обмеження лише одне: пам’ять вашого пристрою.",
            "Yes. Drop in files, a whole folder or an archive and take everything back as one .zip. The only limit is your device’s memory.",
            "Да. Перетащите файлы, целую папку или архив, а результат заберите одним .zip. Ограничение только одно: память вашего устройства.",
        ],
    },
    {
        question: ["Чи працює Ceratora без інтернету?", "Does Ceratora work offline?", "Работает ли Ceratora без интернета?"],
        answer: [
            "Так, якщо хоч раз відкрити її з інтернетом. Видалення фону й стиснення CSS теж треба один раз запустити онлайн, бо вони докачують власні модулі.",
            "Yes, once you have opened it online. Background removal and the CSS minifier also need one run online, because they download extra modules.",
            "Да, если хотя бы раз открыть её с интернетом. Удаление фона и сжатие CSS тоже нужно один раз запустить онлайн, потому что они докачивают свои модули.",
        ],
    },
    {
        question: ["Чи можна зробити favicon зі свого логотипа?", "Can I make a favicon from my logo?", "Можно ли сделать favicon из своего логотипа?"],
        answer: [
            "Так. Відкрийте логотип в інструменті Favicon і завантажте готовий набір: .ico, іконки для iOS та Android, site.webmanifest і код для <head>.",
            "Yes. Open your logo in the Favicon tool and download the whole pack: .ico, iOS and Android icons, site.webmanifest and the code for <head>.",
            "Да. Откройте логотип в инструменте Favicon и скачайте готовый набор: .ico, иконки для iOS и Android, site.webmanifest и код для <head>.",
        ],
    },
];

export const notFoundMessages = defineMessages({
    tag: ["Не знайдено", "Not found", "Не найдено"],
    error: ["Помилка 404", "Error 404", "Ошибка 404"],
    title: ["Сигнал втрачено: такої сторінки немає", "Signal lost: there is no such page", "Сигнал потерян: такой страницы нет"],
    intro: [
        "Можливо, посилання застаріло або в адресі є помилка. З вашими файлами все гаразд: вони нікуди не надсилалися.",
        "The link may be old, or there’s a typo in the address. Your files are fine: they never left your device.",
        "Возможно, ссылка устарела или в адресе есть ошибка. С вашими файлами всё в порядке: они никуда не отправлялись.",
    ],
    search: ["Знайти інструмент, наприклад webp або json", "Search tools, e.g. webp or json", "Найти инструмент, например webp или json"],
    popular: ["Популярні інструменти", "Popular tools", "Популярные инструменты"],
    back: ["На головну", "Back to home", "На главную"],
    requested: ["Запит", "Requested", "Запрос"],
    result: ["Результат", "Result", "Результат"],
});
