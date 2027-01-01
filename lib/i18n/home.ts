import { defineMessages, type Text } from ".";

export const homeMessages = defineMessages({
    metaTitle: [
        "Інструменти для зображень і коду, що не завантажують ваші файли",
        "Free image and code tools that never upload your files",
        "Инструменты для изображений и кода, которые не загружают ваши файлы",
    ],
    metaDescription: [
        "Конвертуйте, стискайте, обрізайте зображення й видаляйте фон. Форматуйте JSON, стискайте CSS, робіть favicon. Безкоштовно, без реєстрації, усе на вашому пристрої.",
        "Convert, compress and crop images or remove backgrounds. Format JSON, minify CSS, make a favicon. Free, no sign-up, everything runs on your device.",
        "Конвертируйте, сжимайте, обрезайте изображения и удаляйте фон. Форматируйте JSON, сжимайте CSS, делайте favicon. Бесплатно, без регистрации, всё на вашем устройстве.",
    ],

    imageTools: ["Зображення", "Image tools", "Изображения"],
    codeTools: ["Код", "Code tools", "Код"],
    how: ["Як це працює", "How it works", "Как это работает"],
    faq: ["Питання", "FAQ", "Вопросы"],
    openApp: ["Відкрити", "Open app", "Открыть"],

    badge: ["Безкоштовно · без реєстрації", "Free · no sign-up", "Бесплатно · без регистрации"],
    title: ["Зображення й код без завантаження на сервер", "Image and code tools that never upload your files", "Изображения и код без загрузки на сервер"],
    intro: [
        "Конвертуйте, стискайте, змінюйте розмір і видаляйте фон. Форматуйте JSON, стискайте CSS, перетворюйте SVG на PNG. Усе працює тут, на вашому пристрої.",
        "Convert, compress, resize and remove backgrounds. Format JSON, minify CSS and turn SVG into PNG. Everything runs here, on your device.",
        "Конвертируйте, сжимайте, меняйте размер и удаляйте фон. Форматируйте JSON, сжимайте CSS, превращайте SVG в PNG. Всё работает здесь, на вашем устройстве.",
    ],
    trySamples: ["Спробувати на прикладі", "Try with sample photos", "Попробовать на примере"],
    searchTools: ["Знайти інструмент: фон, json, webp", "Find a tool: background, json, webp", "Найти инструмент: фон, json, webp"],
    allTools: ["Усі інструменти: {n}", "All {n} tools", "Все инструменты: {n}"],
    openImages: ["Відкрити зображення", "Open image tools", "Открыть изображения"],
    openCode: ["Інструменти для коду", "Code tools", "Инструменты для кода"],
    fact1: ["На пристрої", "No upload", "На устройстве"],
    fact1Hint: ["файли не залишають вкладку", "files stay in this tab", "файлы не покидают вкладку"],
    fact2: ["Без акаунта", "No account", "Без аккаунта"],
    fact2Hint: ["відкрили й працюєте", "open and use", "открыли и работаете"],
    fact3: ["Багато + .zip", "Batch + .zip", "Много + .zip"],
    fact3Hint: ["усі файли разом", "all files at once", "все файлы вместе"],
    fact4: ["Офлайн", "Offline", "Офлайн"],
    fact4Hint: ["як застосунок", "install as an app", "как приложение"],

    drop: ["Перетягніть зображення куди завгодно", "Drop images anywhere", "Перетащите изображения куда угодно"],
    dropMobile: ["Виберіть зображення", "Choose images", "Выберите изображения"],
    formats: ["JPG · PNG · HEIC · WebP · багато одразу", "JPG · PNG · HEIC · WebP · many at once", "JPG · PNG · HEIC · WebP · много сразу"],
    choose: ["Вибрати файли", "Choose files", "Выбрать файлы"],
    orPaste: ["Або вставте код", "Or paste code", "Или вставьте код"],
    orPasteHint: ["JSON, CSS, SVG, JWT… відкриється потрібний інструмент", "JSON, CSS, SVG, JWT… the right tool opens", "JSON, CSS, SVG, JWT… откроется нужный инструмент"],
    heroAlt: [
        "Чорний футуристичний шолом із помаранчевим візором на дощовій нічній вулиці",
        "A black futuristic helmet with a glowing orange visor in a rainy street at night",
        "Чёрный футуристичный шлем с оранжевым визором на дождливой ночной улице",
    ],
    compareSlider: ["Порівняти до й після", "Compare before and after", "Сравнить до и после"],
    batchNote: ["{files} за рецептом «Веб», до 1200 px", "{files}, Web recipe, up to 1200 px", "{files} по рецепту «Веб», до 1200 px"],
    photos: ["{n} фото|{n} фото|{n} фото", "{n} photo|{n} photos", "{n} фото|{n} фото|{n} фото"],
    drawNote: ["світиться!", "it glows!", "светится!"],
    examples: ["Приклади", "Examples", "Примеры"],
    youPaste: ["Ви вставляєте", "You paste", "Вы вставляете"],
    openExample: ["Відкрити приклад", "Open this example", "Открыть пример"],
    jsonNote: ["виправлено зайву кому й лапки", "extra comma and quotes fixed", "исправлены лишняя запятая и кавычки"],
    jwtNote: ["вміст токена, нічого не надіслано", "the token's claims, nothing was sent", "содержимое токена, ничего не отправлено"],
    sqlNote: ["відформатовано", "formatted", "отформатировано"],
    colorNote: ["чотири записи й відтінки", "four notations and shades", "четыре записи и оттенки"],
    checkTitle: ["Перевірте самі", "Check it yourself", "Проверьте сами"],
    check1: ["Відкрийте зображення в Ceratora", "Open an image in Ceratora", "Откройте изображение в Ceratora"],
    check2: ["Вимкніть інтернет", "Turn off the internet", "Отключите интернет"],
    check3: ["Обробіть і збережіть. Усе працює", "Process and save it. It still works", "Обработайте и сохраните. Всё работает"],
    photoCredit: ["Фото на сторінці створено в Gemini і стиснуто в Ceratora", "Photos on this page were made in Gemini and compressed in Ceratora", "Фото на странице созданы в Gemini и сжаты в Ceratora"],

    imagesCount: ["7 інструментів · багато файлів одразу", "7 tools · many files at once", "7 инструментов · много файлов сразу"],
    imagesTitle: ["Безкоштовна обробка зображень у браузері", "Free image tools in your browser", "Бесплатная обработка изображений в браузере"],
    imagesIntro: [
        "Підготуйте зображення для сайту, магазину чи повідомлення. Перетягніть файли, оберіть рецепт і завантажте один файл або .zip.",
        "Get a picture ready for the web, a shop or a message. Drop files, pick a recipe, download one file or a .zip.",
        "Подготовьте изображение для сайта, магазина или сообщения. Перетащите файлы, выберите рецепт и скачайте один файл или .zip.",
    ],
    screenshotImages: ["Екран обробки зображень", "The Image tools screen", "Экран обработки изображений"],

    codeCount: ["{n} інструментів · розумна вставка", "{n} tools · smart paste", "{n} инструментов · умная вставка"],
    codeTitle: ["Інструменти розробника, що лишаються на вашому комп'ютері", "Developer tools that stay on your machine", "Инструменты разработчика, которые остаются на вашем компьютере"],
    codeIntro: [
        "Вставляйте токен, стилі чи відповідь API й не думайте, куди вони потраплять. Розумна вставка сама відкриє потрібний інструмент.",
        "Paste a token, a stylesheet or an API response without wondering where it goes. Smart paste opens the right tool.",
        "Вставляйте токен, стили или ответ API и не думайте, куда они попадут. Умная вставка сама откроет нужный инструмент.",
    ],

    howCount: ["3 кроки", "3 steps", "3 шага"],
    howTitle: ["Ваші файли лишаються в цій вкладці", "Your files stay in this tab", "Ваши файлы остаются в этой вкладке"],
    howIntro: [
        "Жоден сервер не бачить того, що ви відкриваєте. Усю роботу робить ваш пристрій.",
        "No server ever sees what you open. The work is done by your own device.",
        "Ни один сервер не видит того, что вы открываете. Всю работу делает ваше устройство.",
    ],
    device: ["Ваш пристрій · ця вкладка", "Your device · this tab", "Ваше устройство · эта вкладка"],
    step1: ["Перетягніть або вставте", "Drop or paste", "Перетащите или вставьте"],
    step1Hint: ["Зображення, папку чи код", "Images, a folder or a piece of code", "Изображения, папку или код"],
    step2: ["Обробка на пристрої", "Processed on your device", "Обработка на устройстве"],
    step2Hint: ["WebAssembly і Web Workers", "WebAssembly and Web Workers", "WebAssembly и Web Workers"],
    step3: ["Завантажте результат", "Download the result", "Скачайте результат"],
    step3Hint: ["Один файл або .zip", "One file or a .zip", "Один файл или .zip"],
    servers: ["Сервери", "Servers", "Серверы"],
    serversHint: ["Не отримують ваших файлів. Нічого зберігати чи втратити.", "Never get your files. Nothing to store or leak.", "Не получают ваших файлов. Нечего хранить или потерять."],

    install: ["Встановлення", "Install", "Установка"],
    installCount: ["PWA · офлайн", "PWA · offline", "PWA · офлайн"],
    installTitle: ["Встановіть і працюйте офлайн", "Install it. Use it offline.", "Установите и работайте офлайн"],
    installIntro: [
        "Ceratora можна встановити як застосунок просто з браузера. Вона матиме власне вікно й значок і працюватиме без інтернету.",
        "Ceratora is a web app you can install straight from the browser. It gets its own window and icon and keeps working without internet.",
        "Ceratora можно установить как приложение прямо из браузера. У неё будет своё окно и значок, и она работает без интернета.",
    ],
    pwa1: ["Працює офлайн", "Works offline", "Работает офлайн"],
    pwa1Hint: ["Зберігається на пристрої після першого відвідування", "Saved on your device after the first visit", "Сохраняется на устройстве после первого посещения"],
    pwa2: ["Власне вікно", "Its own window", "Своё окно"],
    pwa2Hint: ["Значок на панелі завдань або головному екрані", "An icon in the dock, taskbar or home screen", "Значок на панели задач или главном экране"],
    pwa3: ["Відкриває файли з комп'ютера", "Opens files from your computer", "Открывает файлы с компьютера"],
    pwa3Hint: ["Правою кнопкою на зображенні → «Відкрити за допомогою»", "Right-click an image → Open with", "Правой кнопкой на изображении → «Открыть с помощью»"],
    pwa4: ["Оновлюється в один клік", "Updates in one click", "Обновляется в один клик"],
    pwa4Hint: ["Скаже, коли з'явиться нова версія", "Tells you when a new version is ready", "Сообщит, когда появится новая версия"],
    installApp: ["Встановити", "Install app", "Установить"],
    installed: ["Уже встановлено", "Already installed", "Уже установлено"],
    installNote: [
        "Chrome, Edge: значок встановлення в адресному рядку. iPhone: «Поділитися» → «На початковий екран».",
        "Chrome, Edge: the install icon in the address bar. iPhone: Share → Add to Home Screen.",
        "Chrome, Edge: значок установки в адресной строке. iPhone: «Поделиться» → «На экран „Домой“».",
    ],
    offlineChip: ["Інструменти працюють", "Tools still work", "Инструменты работают"],

    compare: ["Порівняння", "Comparison", "Сравнение"],
    compareCount: ["Без сервера чи з ним", "Without a server or with one", "Без сервера или с ним"],
    compareTitle: ["Чому не звичайний онлайн-конвертер?", "Why not a regular online converter?", "Почему не обычный онлайн-конвертер?"],
    compareIntro: [
        "Конвертер, що обробляє файли на сервері, мусить спершу їх отримати. Ceratora цього не потрібно.",
        "A converter that works on a server has to receive your files first. Ceratora doesn't need to.",
        "Конвертер, который обрабатывает файлы на сервере, должен сначала их получить. Ceratora это не нужно.",
    ],
    feature: ["Що порівнюємо", "Feature", "Что сравниваем"],
    server: ["Конвертер на сервері", "Converter on a server", "Конвертер на сервере"],

    faqCount: ["{n} відповідей", "{n} answers", "{n} ответов"],
    faqTitle: ["Що запитують люди", "Questions people ask", "Что спрашивают люди"],
    faqIntro: ["Короткі відповіді на головне.", "Short answers to the main ones.", "Короткие ответы на главное."],

    ctaHint: ["Перетягніть будь-де на цій сторінці", "Drop it anywhere on this page", "Перетащите в любое место страницы"],
    ctaTitle: ["Почніть з одного зображення", "Start with one image", "Начните с одного изображения"],
    ctaIntro: ["Воно відкриється в редакторі й лишиться на вашому пристрої.", "It opens in Image tools and stays on your device.", "Оно откроется в редакторе и останется на вашем устройстве."],
    pasteCode: ["Вставити код", "Paste code", "Вставить код"],

    footer: ["Інструменти для зображень і коду, що працюють у вашому браузері.", "Private image and code tools that run in your browser.", "Инструменты для изображений и кода, которые работают в вашем браузере."],
    footerNote: ["Файли не завантажуються · Працює офлайн", "Nothing is uploaded · Works offline", "Файлы не загружаются · Работает офлайн"],
});

/** Rows of the comparison: what, Ceratora, a converter on a server. */
export const COMPARISON: [Text, Text, Text][] = [
    [
        ["Де обробляються файли", "Where files are processed", "Где обрабатываются файлы"],
        ["На вашому пристрої", "On your device", "На вашем устройстве"],
        ["На сервері", "On a server", "На сервере"],
    ],
    [
        ["Очікування завантаження", "Waiting for an upload", "Ожидание загрузки"],
        ["Немає", "None", "Нет"],
        ["Залежить від інтернету", "Depends on your connection", "Зависит от интернета"],
    ],
    [
        ["Робота офлайн", "Works offline", "Работа офлайн"],
        ["Так", "Yes", "Да"],
        ["Ні", "No", "Нет"],
    ],
    [
        ["Обмеження розміру й кількості", "Limits on size or count", "Ограничения размера и количества"],
        ["Лише пам'ять пристрою", "Only your device's memory", "Только память устройства"],
        ["Встановлює сервіс", "Set by the service", "Задаёт сервис"],
    ],
    [
        ["Ціна, акаунт, водяний знак", "Price, account, watermark", "Цена, аккаунт, водяной знак"],
        ["Безкоштовно, без акаунта й знаків", "Free, no account, no watermark", "Бесплатно, без аккаунта и знаков"],
        ["Залежить від сервісу", "Depends on the service", "Зависит от сервиса"],
    ],
];

export const FAQ: { question: Text; answer: Text }[] = [
    {
        question: ["Чи завантажуються кудись мої файли?", "Are my files uploaded anywhere?", "Загружаются ли куда-то мои файлы?"],
        answer: [
            "Ні. Зображення й код відкриваються та обробляються у вкладці вашого браузера. Сервера, який би їх отримував, немає, тож немає чого викрасти, зберегти чи потім видаляти.",
            "No. Images and code are opened and processed inside your browser tab. There is no server that receives them, so there is nothing to leak, store or delete later.",
            "Нет. Изображения и код открываются и обрабатываются во вкладке вашего браузера. Сервера, который бы их получал, нет, поэтому нечего украсть, сохранить или потом удалять.",
        ],
    },
    {
        question: ["Чи безкоштовна Ceratora?", "Is Ceratora free?", "Ceratora бесплатна?"],
        answer: [
            "Так. Усі інструменти відкриті одразу, без акаунта, водяних знаків і платних функцій.",
            "Yes. Every tool is open right away, with no account, watermarks or paid features.",
            "Да. Все инструменты открыты сразу, без аккаунта, водяных знаков и платных функций.",
        ],
    },
    {
        question: ["У які формати можна конвертувати?", "Which formats can I convert to?", "В какие форматы можно конвертировать?"],
        answer: [
            "У WebP, AVIF, PNG та JPEG. Відкрити можна JPG, PNG, HEIC з iPhone, WebP, SVG, GIF, BMP, AVIF та інші формати, які розуміє ваш браузер, а також архіви з ними. SVG ще можна зберегти як ICO.",
            "To WebP, AVIF, PNG and JPEG. You can open JPG, PNG, HEIC from an iPhone, WebP, SVG, GIF, BMP, AVIF and other formats your browser understands, as well as archives with them. SVG can also be saved as ICO.",
            "В WebP, AVIF, PNG и JPEG. Открыть можно JPG, PNG, HEIC с iPhone, WebP, SVG, GIF, BMP, AVIF и другие форматы, которые понимает ваш браузер, а также архивы с ними. SVG ещё можно сохранить как ICO.",
        ],
    },
    {
        question: ["Як фон видаляється без сервера?", "How does background removal work without a server?", "Как фон удаляется без сервера?"],
        answer: [
            "Браузер один раз завантажує модель і далі запускає її на вашому пристрої. Модель велика, 115 або 192 МБ, тому вперше це займає час. Саме зображення нікуди не надсилається.",
            "Your browser downloads a model once and then runs it on your device. The model is big, 115 or 192 MB, so the first time takes a while. The image itself is never sent.",
            "Браузер один раз скачивает модель и дальше запускает её на вашем устройстве. Модель большая, 115 или 192 МБ, поэтому в первый раз это занимает время. Само изображение никуда не отправляется.",
        ],
    },
    {
        question: ["Чи можна обробити багато зображень одразу?", "Can I process many images at once?", "Можно ли обработать много изображений сразу?"],
        answer: [
            "Так. Перетягніть файли, цілу папку або архів і завантажте все одним .zip. Обмеження лише одне: пам'ять вашого пристрою.",
            "Yes. Drop files, a whole folder or an archive and download everything as one .zip. The only limit is your device's memory.",
            "Да. Перетащите файлы, целую папку или архив и скачайте всё одним .zip. Ограничение только одно: память вашего устройства.",
        ],
    },
    {
        question: ["Чи працює Ceratora офлайн?", "Can I use Ceratora offline?", "Работает ли Ceratora офлайн?"],
        answer: [
            "Так, після першого відвідування з інтернетом. Лише видалення фону й стиснення CSS треба хоча б раз запустити онлайн, бо вони завантажують окремі модулі.",
            "Yes, after the first visit with internet. Only background removal and the CSS minifier have to be used online once, because they load their own modules.",
            "Да, после первого посещения с интернетом. Только удаление фона и сжатие CSS нужно хотя бы раз запустить онлайн, потому что они загружают отдельные модули.",
        ],
    },
    {
        question: ["Чи можна зробити favicon з мого логотипа?", "Can I make a favicon from my logo?", "Можно ли сделать favicon из моего логотипа?"],
        answer: [
            "Так. Відкрийте логотип в інструменті Favicon і завантажте набір: .ico, іконки для iOS та Android, site.webmanifest і код для <head>.",
            "Yes. Open the logo in the Favicon tool and download the pack: .ico, iOS and Android icons, site.webmanifest and the code for <head>.",
            "Да. Откройте логотип в инструменте Favicon и скачайте набор: .ico, иконки для iOS и Android, site.webmanifest и код для <head>.",
        ],
    },
];

export const notFoundMessages = defineMessages({
    tag: ["Не знайдено", "Not found", "Не найдено"],
    error: ["Помилка 404", "Error 404", "Ошибка 404"],
    title: ["Сигнал втрачено: такої сторінки немає", "Signal lost: there is no such page", "Сигнал потерян: такой страницы нет"],
    intro: [
        "Посилання застаріло або в ньому помилка. Ваші файли в безпеці: вони нікуди не завантажувались.",
        "The link may be old or mistyped. Your files are safe: nothing was ever uploaded.",
        "Ссылка устарела или в ней ошибка. Ваши файлы в безопасности: они никуда не загружались.",
    ],
    search: ["Знайти інструмент, наприклад webp або json", "Search tools, e.g. webp or json", "Найти инструмент, например webp или json"],
    popular: ["Популярні інструменти", "Popular tools", "Популярные инструменты"],
    back: ["На головну", "Back to home", "На главную"],
    requested: ["Запит", "Requested", "Запрос"],
    result: ["Результат", "Result", "Результат"],
});
