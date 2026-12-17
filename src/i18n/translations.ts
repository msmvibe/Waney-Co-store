export type AppLanguage = 'uz' | 'ru' | 'en';

export interface Translations {
  allTab: string;
  searchPlaceholder: string;
  clearSearch: string;
  freeLabel: string;
  newHighlightBadge: string;
  detailsButton: string;
  backButton: string;
  shareButton: string;
  linkCopied: string;
  aboutApp: string;
  screenshotsHeading: string;
  keyFeatures: string;
  systemRequirements: string;
  versionLabel: string;
  platformLabel: string;
  categoryLabel: string;
  searchResultsTitle: (query: string) => string;
  noResultsTitle: string;
  noResultsHint: string;
  emptyCategory: string;
  // Ratings & Reviews
  ratingsAndReviews: string;
  reviewsCountLabel: (count: number) => string;
  noRatingsYet: string;
  rateThisApp: string;
  selectStarsHint: string;
  namePlaceholder: string;
  nameLabel: string;
  commentPlaceholder: string;
  commentLabel: string;
  submitReview: string;
  ratingRequiredError: string;
  reviewSubmittedToast: string;
  noReviewsYet: string;
  anonymousUser: string;
  dateLocale: string;
  installsCountLabel: (formatted: string) => string;
  opensCountLabel: (formatted: string) => string;
  // 5-Tab Bottom Navigation
  tabAll: string;
  tabWaneyStore: string;
  tabSearch: string;
  tabCommunity: string;
  tabProfile: string;
  // Dedicated Views
  waneyStoreHeading: string;
  waneyStoreSubtitle: string;
  communityHeading: string;
  communitySubtitle: string;
  communityEmpty: string;
  searchViewHeading: string;
  searchQuickTopics: string;
  officialBadge: string;
  communityBadge: string;
  // Developer-Only Profile & Free Publishing
  notDeveloperHeading: string;
  notDeveloperSubtitle: string;
  notDeveloperRejectedNote: string;
  applyDeveloperButton: string;
  checkTelegramIdToggle: string;
  checkTelegramIdPlaceholder: string;
  checkTelegramIdButton: string;
  developerRegisterHeading: string;
  developerRegisterSubtitle: string;
  developerFullNameLabel: string;
  developerFullNamePlaceholder: string;
  developerNameLabel: string;
  developerNamePlaceholder: string;
  developerTelegramLabel: string;
  developerTelegramPlaceholder: string;
  developerTelegramIdLabel: string;
  developerTelegramIdPlaceholder: string;
  developerGetIdBotLink: string;
  developerPhoneLabel: string;
  developerPhonePlaceholder: string;
  developerBioLabel: string;
  developerBioPlaceholder: string;
  developerRegisterSubmit: string;
  developerPendingHeading: string;
  developerPendingSubtitle: string;
  developerPendingBadge: string;
  developerVerifiedBadge: string;
  developerFreeOnlyNotice: string;
  developerSubmitPendingSuccess: string;
  statusPending: string;
  statusApproved: string;
  statusRejected: string;
  adminModerationHeading: string;
  adminPendingDevelopers: string;
  adminPendingProducts: string;
  adminApproveButton: string;
  adminRejectButton: string;
  adminEmptyQueue: string;
  profileSignOutButton: string;
  profilePublishButton: string;
  profileMyAppsHeading: string;
  profileNoAppsYet: string;
  profilePublishHeading: string;
  profileCancelButton: string;
  profileSubmitAppButton: string;
  profileDeleteApp: string;
  // PWA Install UI
  pwaInstallTitle: string;
  pwaInstallSubtitle: string;
  pwaInstallButton: string;
  pwaInstallIOSButton: string;
  pwaIOSGuideTitle: string;
  pwaIOSGuideStep1: string;
  pwaIOSGuideStep2: string;
  pwaIOSGuideClose: string;
  pwaDismissAria: string;
  // Super Admin Dashboard
  superAdminTitle: string;
  superAdminSubtitle: string;
  superAdminOfficialPublishNotice: string;
  superAdminPublishButton: string;
  superAdminFeaturedToggle: string;
  superAdminOfficialSuccess: string;
  superAdminOfficialListHeading: string;
  // Empty Hero Welcome Banner
  heroWelcomeBadge: string;
  heroWelcomeTitle: string;
  heroWelcomeSubtitle: string;
  heroWelcomeCta: string;
  // Multi-Media Upload & Editing
  profileEditApp: string;
  profileEditHeading: string;
  profileSaveChangesButton: string;
  screenshotsLimitLabel: (count: number) => string;
  addScreenshotPlaceholder: string;
  addUrlButton: string;
  uploadImageButton: string;
  uploadingMediaLabel: string;
  mediaMaxReachedNote: string;
  closeLightboxAria: string;
  orAddViaUrlToggle: string;
  chooseImagesDeviceHint: string;
  // Universal Download App Header & Modal
  downloadAppButton: string;
  installModalTitle: string;
  installModalSubtitle: string;
  installNowButton: string;
  alreadyInstalledTitle: string;
  alreadyInstalledHint: string;
  browserFallbackHeading: string;
  windowsFallbackSteps: string;
  macosFallbackSteps: string;
  androidFallbackSteps: string;
  iosVisualStep1: string;
  iosVisualStep2: string;
  iosVisualStep3: string;
  downloadDirectApkButton: string;
  downloadDirectWindowsButton: string;
  downloadDirectMacosButton: string;
  adminDirectLinksHeading: string;
  adminDirectLinksSave: string;
  adminDirectLinksSaved: string;
  moreInstallOptionsAria: string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  uz: {
    allTab: 'Barchasi',
    searchPlaceholder: 'Ilova, o‘yin, sayt yoki bot qidirish...',
    clearSearch: 'Qidiruvni tozalash',
    freeLabel: 'Bepul',
    newHighlightBadge: 'Yangi chiqish',
    detailsButton: 'Batafsil',
    backButton: 'Orqaga',
    shareButton: 'Ulashish',
    linkCopied: 'Havola nusxalandi',
    aboutApp: 'Ilova haqida',
    screenshotsHeading: 'Skrinshotlar',
    keyFeatures: 'Asosiy imkoniyatlar',
    systemRequirements: 'Tizim talablari',
    versionLabel: 'Versiya',
    platformLabel: 'Platforma',
    categoryLabel: 'Kategoriya',
    searchResultsTitle: (query) => `Qidiruv natijalari: “${query}”`,
    noResultsTitle: 'Mos mahsulot topilmadi',
    noResultsHint: 'Boshqa kalit so‘z bilan qidirib ko‘ring.',
    emptyCategory: 'Bu bo‘limda hozircha mahsulotlar mavjud emas.',
    ratingsAndReviews: 'Baholar va sharhlar',
    reviewsCountLabel: (count) => `${count} ta sharh`,
    noRatingsYet: 'Hozircha baholanmagan',
    rateThisApp: 'Ilovani baholang',
    selectStarsHint: 'Yulduzchalardan birini tanlang',
    nameLabel: 'Ismingiz',
    namePlaceholder: 'Ismingiz',
    commentLabel: 'Sharhingiz',
    commentPlaceholder: 'Ilova haqida fikringizni yozing...',
    submitReview: 'Sharh qoldirish',
    ratingRequiredError: 'Iltimos, kamida 1 ta yulduzcha tanlang.',
    reviewSubmittedToast: 'Sharhingiz qo‘shildi',
    noReviewsYet: 'Hozircha sharhlar yo‘q. Birinchi bo‘lib baho bering.',
    anonymousUser: 'Foydalanuvchi',
    dateLocale: 'uz-UZ',
    installsCountLabel: (formatted) => `${formatted} yuklab olingan`,
    opensCountLabel: (formatted) => `${formatted} ochilgan`,
    tabAll: 'All',
    tabWaneyStore: 'Waney Store',
    tabSearch: 'Qidiruv',
    tabCommunity: 'Boshqalar',
    tabProfile: 'Profil',
    waneyStoreHeading: 'Waney Store',
    waneyStoreSubtitle:
      'Waney & Co studiyasi tomonidan yaratilgan rasmiy ilovalar, o‘yinlar, veb-platformalar va Telegram botlar.',
    communityHeading: 'Boshqalar',
    communitySubtitle:
      'Mustaqil dasturchilar va hamjamiyat mualliflari tomonidan joylangan ilova, o‘yin, sayt va botlar.',
    communityEmpty: 'Hozircha hamjamiyat mahsulotlari yo‘q.',
    searchViewHeading: 'Do‘kondan qidirish',
    searchQuickTopics: 'Mashhur bo‘limlar',
    officialBadge: 'Waney & Co',
    communityBadge: 'Hamjamiyat',
    notDeveloperHeading: 'Siz developer emassiz',
    notDeveloperSubtitle:
      'Profil bo‘limi faqat tasdiqlangan Waney & Co dasturchilari uchun mo‘ljallangan. Oddiy foydalanuvchilar barcha ilova va botlardan ro‘yxatdan o‘tmasdan bepul foydalanishlari mumkin.',
    notDeveloperRejectedNote:
      'Oldingi arizangiz rad etilgan. Ma’lumotlaringizni yangilab qaytadan ariza topshirishingiz mumkin.',
    applyDeveloperButton: 'Developer sifatida ro‘yxatdan o‘tish',
    checkTelegramIdToggle: 'Developer ID bilan kirish',
    checkTelegramIdPlaceholder: 'Developer Telegram ID (masalan: 123456789)',
    checkTelegramIdButton: 'Kirish',
    developerRegisterHeading: 'Developer sifatida ro‘yxatdan o‘tish',
    developerRegisterSubtitle:
      'Waney & Co Store’da faqat 100% bepul ilova, o‘yin, sayt va Telegram botlar joylanadi.',
    developerFullNameLabel: 'To‘liq ismingiz',
    developerFullNamePlaceholder: 'Masalan: Azizbek Karimov',
    developerNameLabel: 'Studiya yoki Brend nomi',
    developerNamePlaceholder: 'Masalan: Sardor Dev',
    developerTelegramLabel: 'Telegram username',
    developerTelegramPlaceholder: '@username',
    developerTelegramIdLabel: 'Telegram ID',
    developerTelegramIdPlaceholder: 'Masalan: 123456789',
    developerGetIdBotLink: 'Telegram ID ni bilish uchun @waneyco_verifybot ga o‘ting',
    developerPhoneLabel: 'Telefon raqami',
    developerPhonePlaceholder: '+998 90 123 45 67',
    developerBioLabel: 'Bio (Qisqacha ma’lumot)',
    developerBioPlaceholder:
      'Qaysi yo‘nalishda ilovalar yoki botlar yaratishingiz haqida yozing...',
    developerRegisterSubmit: 'Ariza yuborish',
    developerPendingHeading: 'Sizning arizangiz ko‘rib chiqilmoqda',
    developerPendingSubtitle:
      'Admin tasdiqlaganidan so‘ng bepul ilova va Telegram botlaringizni joylashingiz mumkin bo‘ladi.',
    developerPendingBadge: 'Kutilmoqda',
    developerVerifiedBadge: 'Tasdiqlangan Developer',
    developerFreeOnlyNotice: 'Barcha mahsulotlar do‘konda 100% Bepul joylanadi',
    developerSubmitPendingSuccess:
      'Mahsulotingiz tekshiruvga yuborildi (pending). Tasdiqlangach do‘konda ko‘rinadi.',
    statusPending: 'Kutilmoqda',
    statusApproved: 'Tasdiqlangan',
    statusRejected: 'Rad etilgan',
    adminModerationHeading: 'Admin Moderatsiya',
    adminPendingDevelopers: 'Kutilayotgan developerlar',
    adminPendingProducts: 'Kutilayotgan ilova va botlar',
    adminApproveButton: '✅ Tasdiqlash',
    adminRejectButton: '❌ Rad etish',
    adminEmptyQueue: 'Hozircha kutilayotgan arizalar yo‘q.',
    profileSignOutButton: 'Chiqish',
    profilePublishButton: '+ Ilova / Bot joylash',
    profileMyAppsHeading: 'Mening joylagan mahsulotlarim',
    profileNoAppsYet:
      'Siz hali birorta bepul mahsulot joylamadingiz. Yuqoridagi tugma orqali birinchisini qo‘shing.',
    profilePublishHeading: 'Yangi bepul mahsulot joylash',
    profileCancelButton: 'Bekor qilish',
    profileSubmitAppButton: 'Moderatsiyaga yuborish',
    profileDeleteApp: 'O‘chirish',
    pwaInstallTitle: 'Waney & Co Store ilovasini o‘rnating',
    pwaInstallSubtitle: 'Asosiy ekrandan tezkor ochish uchun',
    pwaInstallButton: 'Ilovani o‘rnatish',
    pwaInstallIOSButton: 'iOS ga o‘rnatish',
    pwaIOSGuideTitle: 'iPhone / iPad ga o‘rnatish',
    pwaIOSGuideStep1: 'Safari pastki panelidagi Share (Ulashish) tugmasini bosing.',
    pwaIOSGuideStep2: 'Pastga surib «Add to Home Screen» bandini tanlang.',
    pwaIOSGuideClose: 'Yopish',
    pwaDismissAria: 'Bildirishnomani yopish',
    superAdminTitle: 'Waney & Co Super Admin',
    superAdminSubtitle: 'Rasmiy mahsulotlarni darhol joylash va hamjamiyat arizalarini moderatsiya qilish paneli.',
    superAdminOfficialPublishNotice: 'Rasmiy Waney & Co mahsuloti darhol tasdiqlangan (approved) holatda do‘konga chiqariladi.',
    superAdminPublishButton: '+ Rasmiy mahsulot joylash',
    superAdminFeaturedToggle: 'Bosh sahifa Hero Spotlight bannerida ko‘rsatish',
    superAdminOfficialSuccess: 'Rasmiy Waney & Co mahsuloti tasdiqlangan holda do‘konga qo‘shildi.',
    superAdminOfficialListHeading: 'Rasmiy Waney & Co mahsulotlari',
    heroWelcomeBadge: 'Rasmiy do‘kon',
    heroWelcomeTitle: 'Waney & Co Store’ga xush kelibsiz',
    heroWelcomeSubtitle: 'Rasmiy va mustaqil dasturchilarning 100% bepul ilova, o‘yin, sayt va Telegram botlari yagona platformada.',
    heroWelcomeCta: 'Bo‘limlarni ko‘rish',
    profileEditApp: 'Tahrirlash',
    profileEditHeading: 'Mahsulotni tahrirlash',
    profileSaveChangesButton: 'O‘zgarishlarni saqlash',
    screenshotsLimitLabel: (count) => `Skrinshotlar (${count}/3)`,
    addScreenshotPlaceholder: 'Skrinshot URL (https://...) kiriting',
    addUrlButton: 'Qo‘shish',
    uploadImageButton: 'Rasm yuklash',
    uploadingMediaLabel: 'Yuklanmoqda...',
    mediaMaxReachedNote: 'Maksimal limitga yetildi',
    closeLightboxAria: 'Ko‘rishni yopish',
    orAddViaUrlToggle: 'Yoki havola (URL) orqali qo‘shish',
    chooseImagesDeviceHint: 'Telefon yoki kompyuterdan 3 tagacha rasm tanlang',
    downloadAppButton: 'Ilovani yuklash',
    installModalTitle: 'Waney & Co Store’ni o‘rnatish',
    installModalSubtitle: 'Qurilmangizga 1 bosishda bepul ilova sifatida o‘rnating',
    installNowButton: 'Hozir o‘rnatish',
    alreadyInstalledTitle: 'Ilova allaqachon o‘rnatilgan',
    alreadyInstalledHint:
      'Waney & Co Store qurilmangizda mustaqil ilova sifatida ishlamoqda yoki o‘rnatilgan.',
    browserFallbackHeading: 'Brauzer orqali qo‘lda o‘rnatish',
    windowsFallbackSteps:
      'Chrome yoki Edge brauzerining manzil satridagi o‘rnatish belgisini (⊕) bosing yoki menyudan «Ilovani o‘rnatish»ni tanlang.',
    macosFallbackSteps:
      'Chrome/Edge manzil satridagi o‘rnatish belgisini bosing, yoki Safari’da File → Add to Dock ni tanlang.',
    androidFallbackSteps:
      'Chrome menyusini (⋮) oching va «Ilovani o‘rnatish» yoki «Bosh ekranga qo‘shish»ni bosing.',
    iosVisualStep1: 'Safari pastki panelidagi Share (Ulashish) tugmasini bosing',
    iosVisualStep2: 'Ro‘yxatdan «Add to Home Screen» bandini tanlang',
    iosVisualStep3: 'Yuqori o‘ng burchakdagi «Add» tugmasini bosing',
    downloadDirectApkButton: 'To‘g‘ridan-to‘g‘ri APK yuklash (.apk)',
    downloadDirectWindowsButton: 'Windows o‘rnatgichni yuklash (.exe / .msix)',
    downloadDirectMacosButton: 'macOS o‘rnatgichni yuklash (.dmg)',
    adminDirectLinksHeading: 'Super Admin: To‘g‘ridan-to‘g‘ri fayl havolalari (.apk / .exe / .msix)',
    adminDirectLinksSave: 'Havolalarni saqlash',
    adminDirectLinksSaved: 'Havolalar saqlandi',
    moreInstallOptionsAria: 'Barcha platformalar uchun o‘rnatish oynasi',
  },
  ru: {
    allTab: 'Все',
    searchPlaceholder: 'Поиск приложений, игр, сайтов и ботов...',
    clearSearch: 'Очистить поиск',
    freeLabel: 'Бесплатно',
    newHighlightBadge: 'Новинка',
    detailsButton: 'Подробнее',
    backButton: 'Назад',
    shareButton: 'Поделиться',
    linkCopied: 'Ссылка скопирована',
    aboutApp: 'Об этом приложении',
    screenshotsHeading: 'Скриншоты',
    keyFeatures: 'Основные функции',
    systemRequirements: 'Системные требования',
    versionLabel: 'Версия',
    platformLabel: 'Платформа',
    categoryLabel: 'Категория',
    searchResultsTitle: (query) => `Результаты поиска: «${query}»`,
    noResultsTitle: 'Ничего не найдено',
    noResultsHint: 'Попробуйте изменить поисковый запрос.',
    emptyCategory: 'В этой категории пока нет продуктов.',
    ratingsAndReviews: 'Оценки и отзывы',
    reviewsCountLabel: (count) => `${count} отзывов`,
    noRatingsYet: 'Пока нет оценок',
    rateThisApp: 'Оценить приложение',
    selectStarsHint: 'Выберите количество звёзд',
    nameLabel: 'Ваше имя',
    namePlaceholder: 'Ваше имя',
    commentLabel: 'Отзыв',
    commentPlaceholder: 'Напишите ваш отзыв о приложении...',
    submitReview: 'Оставить отзыв',
    ratingRequiredError: 'Пожалуйста, выберите хотя бы 1 звезду.',
    reviewSubmittedToast: 'Отзыв опубликован',
    noReviewsYet: 'Отзывов пока нет. Оставьте первый отзыв.',
    anonymousUser: 'Пользователь',
    dateLocale: 'ru-RU',
    installsCountLabel: (formatted) => `${formatted} скачиваний`,
    opensCountLabel: (formatted) => `${formatted} открытий`,
    tabAll: 'All',
    tabWaneyStore: 'Waney Store',
    tabSearch: 'Поиск',
    tabCommunity: 'Другие',
    tabProfile: 'Профиль',
    waneyStoreHeading: 'Waney Store',
    waneyStoreSubtitle:
      'Официальные приложения, игры, веб-платформы и Telegram-боты от студии Waney & Co.',
    communityHeading: 'Другие (Сообщество)',
    communitySubtitle:
      'Приложения, игры, сайты и Telegram-боты, опубликованные независимыми разработчиками.',
    communityEmpty: 'Пока нет продуктов от сообщества.',
    searchViewHeading: 'Поиск по магазину',
    searchQuickTopics: 'Популярные категории',
    officialBadge: 'Waney & Co',
    communityBadge: 'Сообщество',
    notDeveloperHeading: 'Вы не разработчик',
    notDeveloperSubtitle:
      'Профиль доступен только подтверждённым разработчикам Waney & Co. Обычные пользователи могут скачивать и открывать все бесплатные продукты без регистрации.',
    notDeveloperRejectedNote:
      'Ваша предыдущая заявка была отклонена. Вы можете обновить данные и подать заявку повторно.',
    applyDeveloperButton: 'Зарегистрироваться как разработчик',
    checkTelegramIdToggle: 'Войти по Developer ID',
    checkTelegramIdPlaceholder: 'Developer Telegram ID (например: 123456789)',
    checkTelegramIdButton: 'Войти',
    developerRegisterHeading: 'Регистрация разработчика',
    developerRegisterSubtitle:
      'В Waney & Co Store публикуются только 100% бесплатные приложения, игры, сайты и Telegram-боты.',
    developerFullNameLabel: 'Полное имя',
    developerFullNamePlaceholder: 'Например: Азизбек Каримов',
    developerNameLabel: 'Название студии или бренда',
    developerNamePlaceholder: 'Например: Sardor Dev',
    developerTelegramLabel: 'Telegram username',
    developerTelegramPlaceholder: '@username',
    developerTelegramIdLabel: 'Telegram ID',
    developerTelegramIdPlaceholder: 'Например: 123456789',
    developerGetIdBotLink: 'Узнать свой Telegram ID через @waneyco_verifybot',
    developerPhoneLabel: 'Номер телефона',
    developerPhonePlaceholder: '+998 90 123 45 67',
    developerBioLabel: 'О разработчике (Bio)',
    developerBioPlaceholder:
      'Кратко расскажите о ваших приложениях и проектах...',
    developerRegisterSubmit: 'Отправить заявку',
    developerPendingHeading: 'Ваша заявка рассматривается',
    developerPendingSubtitle:
      'После подтверждения администратором вы сможете публиковать бесплатные приложения и боты.',
    developerPendingBadge: 'На проверке',
    developerVerifiedBadge: 'Подтверждённый разработчик',
    developerFreeOnlyNotice: 'Все продукты публикуются 100% бесплатно',
    developerSubmitPendingSuccess:
      'Продукт отправлен на проверку (pending). После одобрения он появится в каталоге.',
    statusPending: 'На проверке',
    statusApproved: 'Одобрено',
    statusRejected: 'Отклонено',
    adminModerationHeading: 'Admin Moderatsiya',
    adminPendingDevelopers: 'Заявки разработчиков',
    adminPendingProducts: 'Продукты на проверке',
    adminApproveButton: '✅ Tasdiqlash',
    adminRejectButton: '❌ Rad etish',
    adminEmptyQueue: 'Нет ожидающих заявок.',
    profileSignOutButton: 'Выйти',
    profilePublishButton: '+ Опубликовать приложение / бота',
    profileMyAppsHeading: 'Мои публикации',
    profileNoAppsYet: 'Вы ещё не опубликовали ни одного продукта.',
    profilePublishHeading: 'Публикация бесплатного продукта',
    profileCancelButton: 'Отмена',
    profileSubmitAppButton: 'Отправить на проверку',
    profileDeleteApp: 'Удалить',
    pwaInstallTitle: 'Установите приложение Waney & Co Store',
    pwaInstallSubtitle: 'Для быстрого запуска с главного экрана',
    pwaInstallButton: 'Установить',
    pwaInstallIOSButton: 'Установить на iOS',
    pwaIOSGuideTitle: 'Установка на iPhone / iPad',
    pwaIOSGuideStep1: 'Нажмите кнопку «Поделиться» в панели Safari.',
    pwaIOSGuideStep2: 'Прокрутите вниз и выберите «На экран „Домой“».',
    pwaIOSGuideClose: 'Закрыть',
    pwaDismissAria: 'Закрыть баннер',
    superAdminTitle: 'Waney & Co Super Admin',
    superAdminSubtitle: 'Прямая публикация официальных продуктов и модерация заявок сообщества.',
    superAdminOfficialPublishNotice: 'Официальный продукт Waney & Co публикуется сразу со статусом approved.',
    superAdminPublishButton: '+ Добавить официальный продукт',
    superAdminFeaturedToggle: 'Показывать в Hero Spotlight на главной',
    superAdminOfficialSuccess: 'Официальный продукт Waney & Co успешно опубликован.',
    superAdminOfficialListHeading: 'Официальные продукты Waney & Co',
    heroWelcomeBadge: 'Официальный магазин',
    heroWelcomeTitle: 'Добро пожаловать в Waney & Co Store',
    heroWelcomeSubtitle: '100% бесплатные приложения, игры, сайты и Telegram-боты от Waney & Co и независимых разработчиков.',
    heroWelcomeCta: 'Смотреть разделы',
    profileEditApp: 'Изменить',
    profileEditHeading: 'Редактировать продукт',
    profileSaveChangesButton: 'Сохранить изменения',
    screenshotsLimitLabel: (count) => `Скриншоты (${count}/3)`,
    addScreenshotPlaceholder: 'URL скриншота (https://...)',
    addUrlButton: 'Добавить',
    uploadImageButton: 'Загрузить фото',
    uploadingMediaLabel: 'Загрузка...',
    mediaMaxReachedNote: 'Достигнут лимит',
    closeLightboxAria: 'Закрыть просмотр',
    orAddViaUrlToggle: 'Или добавить по ссылке (URL)',
    chooseImagesDeviceHint: 'Выберите до 3 изображений с телефона или компьютера',
    downloadAppButton: 'Скачать приложение',
    installModalTitle: 'Установить Waney & Co Store',
    installModalSubtitle: 'Установите на устройство в 1 клик как нативное приложение',
    installNowButton: 'Установить сейчас',
    alreadyInstalledTitle: 'Приложение уже установлено',
    alreadyInstalledHint:
      'Waney & Co Store уже установлен или запущен как отдельное приложение.',
    browserFallbackHeading: 'Ручная установка через браузер',
    windowsFallbackSteps:
      'Нажмите значок установки (⊕) в адресной строке Chrome или Edge, либо откройте меню браузера → «Установить приложение».',
    macosFallbackSteps:
      'Нажмите значок установки в адресной строке Chrome/Edge или в Safari выберите «Файл» → «Добавить в Dock».',
    androidFallbackSteps:
      'Откройте меню Chrome (⋮) и выберите «Установить приложение» или «Добавить на гл. экран».',
    iosVisualStep1: 'Нажмите кнопку «Поделиться» (Share) в нижней панели Safari',
    iosVisualStep2: 'Прокрутите вниз и выберите «На экран „Домой“»',
    iosVisualStep3: 'Нажмите «Добавить» в правом верхнем углу',
    downloadDirectApkButton: 'Скачать прямой APK (.apk)',
    downloadDirectWindowsButton: 'Скачать установщик Windows (.exe / .msix)',
    downloadDirectMacosButton: 'Скачать установщик macOS (.dmg)',
    adminDirectLinksHeading: 'Super Admin: Прямые ссылки на файлы (.apk / .exe / .msix)',
    adminDirectLinksSave: 'Сохранить ссылки',
    adminDirectLinksSaved: 'Ссылки сохранены',
    moreInstallOptionsAria: 'Открыть окно установки для всех платформ',
  },
  en: {
    allTab: 'All',
    searchPlaceholder: 'Search apps, games, websites, or bots...',
    clearSearch: 'Clear search',
    freeLabel: 'Free',
    newHighlightBadge: 'Featured',
    detailsButton: 'Details',
    backButton: 'Back',
    shareButton: 'Share',
    linkCopied: 'Link copied',
    aboutApp: 'About this app',
    screenshotsHeading: 'Screenshots',
    keyFeatures: 'Key features',
    systemRequirements: 'System requirements',
    versionLabel: 'Version',
    platformLabel: 'Platform',
    categoryLabel: 'Category',
    searchResultsTitle: (query) => `Search results for “${query}”`,
    noResultsTitle: 'No matching apps found',
    noResultsHint: 'Try searching with a different keyword.',
    emptyCategory: 'No items in this category yet.',
    ratingsAndReviews: 'Ratings and reviews',
    reviewsCountLabel: (count) => `${count} reviews`,
    noRatingsYet: 'No ratings yet',
    rateThisApp: 'Rate this app',
    selectStarsHint: 'Tap a star to rate',
    nameLabel: 'Your name',
    namePlaceholder: 'Your name',
    commentLabel: 'Review',
    commentPlaceholder: 'Describe your experience with this app...',
    submitReview: 'Submit review',
    ratingRequiredError: 'Please select at least 1 star.',
    reviewSubmittedToast: 'Review posted',
    noReviewsYet: 'No reviews yet. Be the first to share your thoughts.',
    anonymousUser: 'User',
    dateLocale: 'en-US',
    installsCountLabel: (formatted) => `${formatted} downloads`,
    opensCountLabel: (formatted) => `${formatted} opens`,
    tabAll: 'All',
    tabWaneyStore: 'Waney Store',
    tabSearch: 'Search',
    tabCommunity: 'Community',
    tabProfile: 'Profile',
    waneyStoreHeading: 'Waney Store',
    waneyStoreSubtitle:
      'Official apps, desktop tools, games, websites, and Telegram bots crafted by Waney & Co.',
    communityHeading: 'Community',
    communitySubtitle:
      'Apps, games, websites, and Telegram bots published by independent developers and creators.',
    communityEmpty: 'No community apps yet.',
    searchViewHeading: 'Search Store',
    searchQuickTopics: 'Browse Categories',
    officialBadge: 'Waney & Co',
    communityBadge: 'Community',
    notDeveloperHeading: 'You are not a developer',
    notDeveloperSubtitle:
      'Developer profiles are exclusively for verified Waney & Co creators. Visitors can browse, open, and download every free app and bot with no account required.',
    notDeveloperRejectedNote:
      'Your previous application was declined. You can update your details and re-apply below.',
    applyDeveloperButton: 'Register as a Developer',
    checkTelegramIdToggle: 'Sign in with Developer ID',
    checkTelegramIdPlaceholder: 'Developer Telegram ID (e.g. 123456789)',
    checkTelegramIdButton: 'Sign in',
    developerRegisterHeading: 'Register as a Developer',
    developerRegisterSubtitle:
      'All apps, games, websites, and Telegram bots on Waney & Co Store are 100% Free.',
    developerFullNameLabel: 'Full Name',
    developerFullNamePlaceholder: 'e.g. Azizbek Karimov',
    developerNameLabel: 'Studio / Brand Name',
    developerNamePlaceholder: 'e.g. Sardor Dev',
    developerTelegramLabel: 'Telegram Username',
    developerTelegramPlaceholder: '@username',
    developerTelegramIdLabel: 'Telegram ID',
    developerTelegramIdPlaceholder: 'e.g. 123456789',
    developerGetIdBotLink: 'Get your Telegram ID via @waneyco_verifybot',
    developerPhoneLabel: 'Phone Number',
    developerPhonePlaceholder: '+998 90 123 45 67',
    developerBioLabel: 'Developer Bio',
    developerBioPlaceholder:
      'Briefly describe the free apps, bots, or games you build...',
    developerRegisterSubmit: 'Submit Application',
    developerPendingHeading: 'Your application is under review',
    developerPendingSubtitle:
      'Once approved by the admin, you can publish free apps, games, websites, and Telegram bots.',
    developerPendingBadge: 'Pending review',
    developerVerifiedBadge: 'Verified Developer',
    developerFreeOnlyNotice: 'All store items are published 100% Free',
    developerSubmitPendingSuccess:
      'Your product was submitted for review (pending). It will appear publicly once approved.',
    statusPending: 'Pending',
    statusApproved: 'Approved',
    statusRejected: 'Rejected',
    adminModerationHeading: 'Admin Moderatsiya',
    adminPendingDevelopers: 'Pending Developers',
    adminPendingProducts: 'Pending Apps & Bots',
    adminApproveButton: '✅ Tasdiqlash',
    adminRejectButton: '❌ Rad etish',
    adminEmptyQueue: 'No pending submissions right now.',
    profileSignOutButton: 'Sign out',
    profilePublishButton: '+ Publish App / Bot',
    profileMyAppsHeading: 'My Published Apps & Bots',
    profileNoAppsYet: 'You have not published any free apps or bots yet.',
    profilePublishHeading: 'Publish a Free App or Bot',
    profileCancelButton: 'Cancel',
    profileSubmitAppButton: 'Submit for review',
    profileDeleteApp: 'Delete',
    pwaInstallTitle: 'Install Waney & Co Store',
    pwaInstallSubtitle: 'Launch faster directly from your home screen',
    pwaInstallButton: 'Install App',
    pwaInstallIOSButton: 'Install on iOS',
    pwaIOSGuideTitle: 'Install on iPhone / iPad',
    pwaIOSGuideStep1: 'Tap the Share button in the Safari toolbar.',
    pwaIOSGuideStep2: 'Scroll down and tap Add to Home Screen.',
    pwaIOSGuideClose: 'Close',
    pwaDismissAria: 'Dismiss banner',
    superAdminTitle: 'Waney & Co Super Admin',
    superAdminSubtitle: 'Publish official Waney & Co products directly and moderate developer submissions.',
    superAdminOfficialPublishNotice: 'Official Waney & Co products are published immediately as approved.',
    superAdminPublishButton: '+ Publish Official Product',
    superAdminFeaturedToggle: 'Feature in main Hero Spotlight',
    superAdminOfficialSuccess: 'Official Waney & Co product published as approved.',
    superAdminOfficialListHeading: 'Official Waney & Co Products',
    heroWelcomeBadge: 'Official Store',
    heroWelcomeTitle: 'Welcome to Waney & Co Store',
    heroWelcomeSubtitle: 'Explore 100% free apps, games, websites, and Telegram bots by Waney & Co and independent developers.',
    heroWelcomeCta: 'Browse Categories',
    profileEditApp: 'Edit',
    profileEditHeading: 'Edit Product',
    profileSaveChangesButton: 'Save Changes',
    screenshotsLimitLabel: (count) => `Screenshots (${count}/3)`,
    addScreenshotPlaceholder: 'Enter screenshot URL (https://...)',
    addUrlButton: 'Add',
    uploadImageButton: 'Upload Image',
    uploadingMediaLabel: 'Uploading...',
    mediaMaxReachedNote: 'Maximum reached',
    closeLightboxAria: 'Close preview',
    orAddViaUrlToggle: 'Or add via URL',
    chooseImagesDeviceHint: 'Select up to 3 images from your phone or computer',
    downloadAppButton: 'Download App',
    installModalTitle: 'Install Waney & Co Store',
    installModalSubtitle: 'Get 1-click native app access on your device',
    installNowButton: 'Install Now',
    alreadyInstalledTitle: 'App is already installed',
    alreadyInstalledHint:
      'Waney & Co Store is already installed or running in standalone mode.',
    browserFallbackHeading: 'Manual browser installation',
    windowsFallbackSteps:
      'Click the install icon (⊕) in the Chrome or Edge address bar, or open the browser menu → “Install Waney & Co Store”.',
    macosFallbackSteps:
      'Click the install icon in Chrome/Edge address bar, or in Safari choose File → Add to Dock.',
    androidFallbackSteps:
      'Open the Chrome menu (⋮) and tap “Install app” or “Add to Home screen”.',
    iosVisualStep1: 'Tap the Share icon in the Safari toolbar',
    iosVisualStep2: 'Scroll down and tap “Add to Home Screen”',
    iosVisualStep3: 'Tap “Add” in the top-right corner',
    downloadDirectApkButton: 'Download Direct APK (.apk)',
    downloadDirectWindowsButton: 'Download Windows Installer (.exe / .msix)',
    downloadDirectMacosButton: 'Download macOS Installer (.dmg)',
    adminDirectLinksHeading: 'Super Admin: Direct Installer Links (.apk / .exe / .msix)',
    adminDirectLinksSave: 'Save Links',
    adminDirectLinksSaved: 'Links saved',
    moreInstallOptionsAria: 'Open install options for all platforms',
  },
};
