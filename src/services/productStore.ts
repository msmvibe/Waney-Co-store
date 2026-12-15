import type { ProductCategory, ProductInput, StoreProduct } from '../types/product';

export const HERO_BACKDROP_IMAGE =
  '/src/assets/images/light_hero_editorial_stage_1796891516490.jpg';

export const STUDIO_ICON_PRESETS: Record<ProductCategory, string> = {
  'Mobile Apps': '/src/assets/images/light_icon_mobile_1796891517648.jpg',
  'PC Apps': '/src/assets/images/light_icon_pc_1796891518931.jpg',
  Games: '/src/assets/images/light_icon_game_1796891517890.jpg',
  Websites: '/src/assets/images/light_icon_web_1796891519717.jpg',
  'Telegram Bots': '/src/assets/images/light_icon_bot_1796891518735.jpg',
};

export const INITIAL_DEMO_PRODUCTS: StoreProduct[] = [
  // Mobile Apps
  {
    id: 'prod-focusring-mobile',
    title: 'FocusRing',
    tagline: 'Kundalik odatlar ritmi va chuqur diqqat intervallari uchun minimalist taymer.',
    description:
      'FocusRing charchatadigan statistikalar va ortiqcha bildirishnomalarsiz kundalik ish maromini saqlashga yordam beradi. Taktil tebranish va silliq halqali taymer diqqatni jamlashni tabiiy jarayonga aylantiradi.',
    category: 'Mobile Apps',
    platform: 'Android / iOS',
    version: 'v3.1.0',
    iconUrl: STUDIO_ICON_PRESETS['Mobile Apps'],
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE, STUDIO_ICON_PRESETS['Mobile Apps']],
    accentTint: 'from-[#DCEBFF] via-[#EFF5FF] to-[#E3E9FF]',
    actionUrl: 'https://waney.co/downloads/focusring-apk',
    features: [
      'Moslashuvchan Pomodoro va chuqur ish intervallari',
      'Kunduzgi va tungi ekran rejimlari',
      'Oflayn rejimda to‘liq ishlash va lokal saqlash',
      'Bosh ekran uchun minimalist vidjetlar',
    ],
    requirements: 'Android 10.0+ yoki iOS 15+ · 28 MB bo‘sh joy',
    isFeatured: true,
    downloadsCount: 1240,
    createdAt: '2026-11-14T08:45:00.000Z',
    updatedAt: '2026-12-02T16:00:00.000Z',
  },
  {
    id: 'prod-pocketvault-mobile',
    title: 'VaultNote Mobile',
    tagline: 'Shifrlangan tezkor qaydlar va ovozli eslatmalar ilovasi.',
    description:
      'VaultNote Mobile barcha muhim g‘oyalar, parollar va tezkor audio qaydlar uchun xavfsiz cho‘ntak daftaridir. Internetga ulanmasdan ham bir zumda qidiruv va biometrik qulf ishlaydi.',
    category: 'Mobile Apps',
    platform: 'Android',
    version: 'v2.0.4',
    iconUrl: STUDIO_ICON_PRESETS['Mobile Apps'],
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE],
    accentTint: 'from-[#E0E7FF] via-[#EEF2FF] to-[#DBEAFE]',
    actionUrl: 'https://waney.co/downloads/vaultnote-apk',
    features: [
      'Lokal AES-256 shifrlash va FaceID/barmoq izi qulfi',
      'Ovozli qaydlarni avtomatik matnga aylantirish',
      'Markdown va teglar bilan tartiblash',
      'Reklamasiz va kuzatuvchilarsiz ishlash',
    ],
    requirements: 'Android 11.0+ · 34 MB bo‘sh joy',
    isFeatured: false,
    downloadsCount: 580,
    createdAt: '2026-10-08T08:45:00.000Z',
    updatedAt: '2026-11-22T12:00:00.000Z',
  },

  // PC Apps
  {
    id: 'prod-framedesk-pc',
    title: 'FrameDesk Studio',
    tagline: 'Chalg‘ituvchi elementlarsiz ishchi oynalar boshqaruvi va tezkor ishga tushirgich.',
    description:
      'FrameDesk Studio kompyuter ekranidagi oynalarni aniq geometrik panjara asosida joylashtiradi va klaviatura yorliqlari orqali loyihalar o‘rtasida bir zumda almashish imkonini beradi.',
    category: 'PC Apps',
    platform: 'Windows / Mac',
    version: 'v1.8.2',
    iconUrl: STUDIO_ICON_PRESETS['PC Apps'],
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE, STUDIO_ICON_PRESETS['PC Apps']],
    accentTint: 'from-[#D1FAE5] via-[#ECFDF5] to-[#D5F5EE]',
    actionUrl: 'https://waney.co/downloads/framedesk',
    features: [
      'Bir tugma bilan 12 xil ekran maketi shablonlari',
      'Global tezkor qidiruv va ilova ishga tushirish paneli',
      'Monitorlar ulanishida ishchi maydonni avtomatik tiklash',
      'Kam xotira sarfi va nativ GPU tezlashtiruvi',
    ],
    requirements: 'macOS 13+ (Apple Silicon / Intel) yoki Windows 11 64-bit · 120 MB RAM',
    isFeatured: false,
    downloadsCount: 920,
    createdAt: '2026-09-20T11:30:00.000Z',
    updatedAt: '2026-11-18T10:15:00.000Z',
  },
  {
    id: 'prod-cleancast-pc',
    title: 'CleanCast Recorder',
    tagline: '60 FPS ekran yozuvi va studiya darajasidagi shovqin tozalash vositasi.',
    description:
      'CleanCast Recorder dasturchilar, dizaynerlar va taqdimotchilar uchun yaratilgan yengil ekran yozuvchi. Kursor harakatlarini avtomatik silliqlashtiradi va ortiqcha fon shovqinini olib tashlaydi.',
    category: 'PC Apps',
    platform: 'Windows / Mac',
    version: 'v1.4.0',
    iconUrl: STUDIO_ICON_PRESETS['PC Apps'],
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE],
    accentTint: 'from-[#CCFBF1] via-[#F0FDFA] to-[#D1FAE5]',
    actionUrl: 'https://waney.co/downloads/cleancast',
    features: [
      'Apparat tezlashtirilgan 4K/60FPS video yozuv',
      'Avtomatik kursor fokus va silliq zoom effektlari',
      'Mikrofon ovozini real vaqtda tozalash',
      'Bir bosishda MP4 yoki WebM eksport',
    ],
    requirements: 'Windows 10/11 yoki macOS 13+ · 200 MB RAM',
    isFeatured: false,
    downloadsCount: 410,
    createdAt: '2026-09-02T11:30:00.000Z',
    updatedAt: '2026-11-14T10:15:00.000Z',
  },

  // Games
  {
    id: 'prod-monolith-game',
    title: 'Monolith Grid',
    tagline: 'Protsedural darajalarga ega navbatli geometrik mantiqiy o‘yin.',
    description:
      'Monolith Grid fazoviy tafakkurni sinovdan o‘tkazuvchi sokin, ammo chuqur strategik boshqotirma. Har bir qadamda yorug‘lik vektorlarini boshqarib, monolit bloklarni muvozanat nuqtasiga keltiring.',
    category: 'Games',
    platform: 'Windows / Mac',
    version: 'v1.2.4',
    iconUrl: STUDIO_ICON_PRESETS.Games,
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE, STUDIO_ICON_PRESETS.Games],
    accentTint: 'from-[#EAE4FF] via-[#F4F1FF] to-[#E1E5FF]',
    actionUrl: 'https://waney.co/downloads/monolith-grid',
    features: [
      '80 ta qo‘lda ishlangan bosqich va cheksiz kunlik rejim',
      'Minimalist sintezator ovoz dizayni',
      'Klaviatura, sichqoncha va geympad bilan to‘liq boshqaruv',
      '60+ FPS silliq animatsiyalar va tezkor qayta urinish',
    ],
    requirements: 'Windows 10/11 yoki macOS 12+ · OpenGL 3.3 qo‘llovi · 450 MB disk',
    isFeatured: true,
    downloadsCount: 1480,
    createdAt: '2026-11-24T15:00:00.000Z',
    updatedAt: '2026-12-03T12:10:00.000Z',
  },
  {
    id: 'prod-orbitchase-game',
    title: 'Orbit Drift',
    tagline: 'Gravitatsion halqalar bo‘ylab yuqori tezlikdagi refleks arkadasi.',
    description:
      'Orbit Drift sizdan aniq vaqtni his qilishni talab qiluvchi dinamik kosmik arkada. Sayyoralar tortishish maydonidan sakrab o‘ting va rekord masofalarni zabt eting.',
    category: 'Games',
    platform: 'Windows / Android',
    version: 'v1.1.0',
    iconUrl: STUDIO_ICON_PRESETS.Games,
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE],
    accentTint: 'from-[#F3E8FF] via-[#FAF5FF] to-[#EDE9FE]',
    actionUrl: 'https://waney.co/downloads/orbit-drift',
    features: [
      'Fizikaga asoslangan silliq orbital harakat',
      '30 ta intensiv sinov sektori va cheksiz rejim',
      'Bir tugmali tezkor boshqaruv mexanikasi',
      'Oflayn rekordlar jadvali',
    ],
    requirements: 'Windows 10+ yoki Android 10+ · 180 MB disk',
    isFeatured: false,
    downloadsCount: 620,
    createdAt: '2026-08-18T15:00:00.000Z',
    updatedAt: '2026-10-29T12:10:00.000Z',
  },

  // Websites
  {
    id: 'prod-aether-web',
    title: 'Aether Docs',
    tagline: 'Mahsulot hujjatlari va yangilanishlar jurnali uchun tezkor veb-platforma.',
    description:
      'Aether Docs dasturchilar va mahsulot jamoalari uchun yengil, qidiruvga moslashtirilgan onlayn hujjatlar nashriyoti. Markdown fayllarni bir necha soniyada o‘qishga qulay veb-sahifaga aylantiradi.',
    category: 'Websites',
    platform: 'Web',
    version: 'v2.0.1',
    iconUrl: STUDIO_ICON_PRESETS.Websites,
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE, STUDIO_ICON_PRESETS.Websites],
    accentTint: 'from-[#FFE8D6] via-[#FFF4EA] to-[#FEF0D4]',
    actionUrl: 'https://waney.co/aether-docs',
    features: [
      'Bir zumda ishlaydigan klaviatura qidiruvi (Cmd/Ctrl + K)',
      'Avtomatik versiyalar tarixi va o‘zgarishlar lentasi',
      'Barcha ekran o‘lchamlariga moslashuvchan tipografika',
      'Maxsus domen ulash va SEO tayyorligi',
    ],
    requirements: 'Zamonaviy veb-brauzer (Chrome, Safari, Firefox, Edge)',
    isFeatured: true,
    downloadsCount: 790,
    createdAt: '2026-11-28T10:00:00.000Z',
    updatedAt: '2026-12-04T09:30:00.000Z',
  },
  {
    id: 'prod-prismpalette-web',
    title: 'Prism Contrast Lab',
    tagline: 'Dizayn tizimlari uchun WCAG kontrast va rang tokenlari generatori.',
    description:
      'Prism Contrast Lab interfeys dizaynerlari va frontend muhandislariga qorong‘u hamda yorug‘ mavzular uchun mukammal muvozanatli rang juftliklarini real vaqtda sinash imkonini beradi.',
    category: 'Websites',
    platform: 'Web',
    version: 'v1.6.0',
    iconUrl: STUDIO_ICON_PRESETS.Websites,
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE],
    accentTint: 'from-[#FEF3C7] via-[#FFFBEB] to-[#FFEDD5]',
    actionUrl: 'https://waney.co/prism-lab',
    features: [
      'WCAG AA va AAA standartlari bo‘yicha tezkor tekshiruv',
      'Tailwind CSS v4 o‘zgaruvchilari ko‘rinishida eksport',
      'OKLCH va sRGB rang fazolari bilan ishlash',
      'Ro‘yxatdan o‘tishsiz bepul brauzer vositasi',
    ],
    requirements: 'Har qanday zamonaviy desktop yoki mobil brauzer',
    isFeatured: false,
    downloadsCount: 350,
    createdAt: '2026-09-12T10:00:00.000Z',
    updatedAt: '2026-11-11T09:30:00.000Z',
  },

  // Telegram Bots
  {
    id: 'prod-pulserelay-bot',
    title: 'PulseRelay Bot',
    tagline: 'Jamoaviy bildirishnomalar va tezkor Telegram webhook marshrutizatori.',
    description:
      'PulseRelay Bot ishchi guruhlar va kanallar uchun avtomatlashtirilgan xabarnoma tizimi. GitHub, server hodisalari va to‘lov tizimlaridan keladigan signallarni bir soniya ichida tartibli Telegram xabariga aylantiradi.',
    category: 'Telegram Bots',
    platform: 'Telegram',
    version: 'v2.4.0',
    iconUrl: STUDIO_ICON_PRESETS['Telegram Bots'],
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE, STUDIO_ICON_PRESETS['Telegram Bots']],
    accentTint: 'from-[#D8F1FF] via-[#EEF9FF] to-[#D4F6FB]',
    actionUrl: 'https://t.me/WaneyStudioBot',
    features: [
      'Real vaqt rejimida webhook va API xabarlarini filtrlash',
      'Guruhlar bo‘yicha aqlli yo‘naltirish va jim rejim jadvali',
      'Inline tugmalar orqali tezkor tasdiqlash ssenariylari',
      'Nol kechikishli engil arxitektura',
    ],
    requirements: 'Telegram ilovasi (iOS, Android, Desktop yoki Web)',
    isFeatured: false,
    downloadsCount: 1120,
    createdAt: '2026-10-12T09:00:00.000Z',
    updatedAt: '2026-11-28T14:20:00.000Z',
  },
  {
    id: 'prod-briefdigest-bot',
    title: 'BriefDigest Bot',
    tagline: 'Guruh suhbatlari va uzoq maqolalarni qisqa xulosalarga aylantiruvchi bot.',
    description:
      'BriefDigest Bot band jamoalar uchun Telegram chatlaridagi yuzlab xabarlarni o‘qishga qulay 5 ta asosiy fikrga qisqartirib beradi va kunlik hisobot yuboradi.',
    category: 'Telegram Bots',
    platform: 'Telegram',
    version: 'v1.9.1',
    iconUrl: STUDIO_ICON_PRESETS['Telegram Bots'],
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE],
    accentTint: 'from-[#CFFAFE] via-[#ECFEFF] to-[#E0F2FE]',
    actionUrl: 'https://t.me/BriefDigestBot',
    features: [
      'O‘zbek, ingliz va rus tillarida aniq xulosa chiqarish',
      'Havolalar va PDF hujjatlardan asosiy bandlarni ajratish',
      'Guruh adminlari uchun kunlik jadval sozlamasi',
      'Maxfiylik: xabarlar serverda saqlanmaydi',
    ],
    requirements: 'Telegram hisobi va faol internet aloqasi',
    isFeatured: false,
    downloadsCount: 540,
    source: 'official',
    authorName: 'Waney & Co',
    createdAt: '2026-09-25T09:00:00.000Z',
    updatedAt: '2026-11-19T14:20:00.000Z',
  },
  // Community (Boshqalar) initial developer items
  {
    id: 'comm-toshkent-metro',
    title: 'Toshkent Metro Map',
    tagline: 'Toshkent metropoliteni bekatlari, marshrut va vaqt hisoblagichi.',
    description:
      'Mustaqil dasturchi tomonidan yaratilgan tezkor oflayn Toshkent metro xaritasi. Eng qisqa yo‘nalishni va o‘tish bekatlarini bir soniyada ko‘rsatadi.',
    category: 'Mobile Apps',
    platform: 'Android / iOS',
    version: 'v1.5.0',
    iconUrl: STUDIO_ICON_PRESETS['Mobile Apps'],
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE],
    actionUrl: 'https://t.me/ToshkentMetroApp',
    features: [
      'Barcha metro liniyalari va yangi bekatlar xaritasi',
      'Oflayn marshrut va vaqt hisoblash',
      'O‘zbek, rus va ingliz tillarida interfeys',
    ],
    requirements: 'Android 9.0+ yoki iOS 14+',
    isFeatured: false,
    downloadsCount: 430,
    source: 'community',
    authorName: 'Sardorbek Dev',
    createdAt: '2026-11-10T10:00:00.000Z',
    updatedAt: '2026-11-29T12:00:00.000Z',
  },
  {
    id: 'comm-uzbekprompt-web',
    title: 'UzbekPrompt Hub',
    tagline: 'Ish va ta’lim uchun tayyor promptlar va veb-vositalar katalogi.',
    description:
      'Hamjamiyat mualliflari tomonidan to‘plangan o‘zbek tilidagi foydali promptlar, shablonlar va tezkor produktivlik vositalari sayti.',
    category: 'Websites',
    platform: 'Web',
    version: 'v1.2.0',
    iconUrl: STUDIO_ICON_PRESETS.Websites,
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE],
    actionUrl: 'https://uzbekprompt.uz',
    features: [
      'Bir bosishda nusxalash va toifalash',
      'Dasturchilar va talabalar uchun bo‘limlar',
      'Ro‘yxatdan o‘tishsiz bepul foydalanish',
    ],
    requirements: 'Har qanday zamonaviy brauzer',
    isFeatured: false,
    downloadsCount: 310,
    source: 'community',
    authorName: 'Madina Studio',
    createdAt: '2026-11-15T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'comm-noteflow-bot',
    title: 'NoteFlow Bot',
    tagline: 'Telegram ichida tezkor eslatmalar va vazifalar ro‘yxatini yurituvchi bot.',
    description:
      'NoteFlow Bot kundalik vazifalar, xarid ro‘yxatlari va vaqtli eslatmalarni to‘g‘ridan-to‘g‘ri Telegram chatida tartibga solishga yordam beradi.',
    category: 'Telegram Bots',
    platform: 'Telegram',
    version: 'v1.1.3',
    iconUrl: STUDIO_ICON_PRESETS['Telegram Bots'],
    previewUrl: HERO_BACKDROP_IMAGE,
    screenshots: [HERO_BACKDROP_IMAGE],
    actionUrl: 'https://t.me/NoteFlowUzBot',
    features: [
      'Ovozli va matnli tezkor eslatmalar',
      'Takrorlanuvchi kunlik rejalar',
      'Minimalist inline tugmalar',
    ],
    requirements: 'Telegram ilovasi',
    isFeatured: false,
    downloadsCount: 640,
    source: 'community',
    authorName: 'Jasur Karimov',
    createdAt: '2026-11-18T10:00:00.000Z',
    updatedAt: '2026-12-03T15:00:00.000Z',
  },
];

const STORAGE_KEY = 'waney_store_products_v3';
const COMMUNITY_SEED_FLAG = 'waney_store_community_seeded_v1';
const LEGACY_STORAGE_KEYS = ['waney_store_products_v2', 'waney_store_products_v1'];

function normalizeCategory(rawCategory: string): ProductCategory {
  if (rawCategory === 'Bots' || rawCategory === 'Telegram Bots') {
    return 'Telegram Bots';
  }
  if (rawCategory === 'Mobile Apps') return 'Mobile Apps';
  if (rawCategory === 'PC Apps') return 'PC Apps';
  if (rawCategory === 'Games') return 'Games';
  if (rawCategory === 'Websites') return 'Websites';
  return 'Mobile Apps';
}

function upgradeLegacyAsset(product: StoreProduct): StoreProduct {
  const category = normalizeCategory(String(product.category));
  const isOldAsset =
    !product.iconUrl ||
    product.iconUrl.includes('icon_telegram_bot_') ||
    product.iconUrl.includes('icon_pc_app_') ||
    product.iconUrl.includes('icon_mobile_app_') ||
    product.iconUrl.includes('icon_game_app_') ||
    product.iconUrl.includes('icon_website_app_');

  const isOldHero =
    !product.previewUrl || product.previewUrl.includes('hero_ecosystem_backdrop_');

  const seedMatch = INITIAL_DEMO_PRODUCTS.find((p) => p.id === product.id);
  const resolvedDownloads =
    typeof product.downloadsCount === 'number'
      ? product.downloadsCount
      : seedMatch?.downloadsCount ?? 0;

  return {
    ...product,
    category,
    downloadsCount: resolvedDownloads,
    source: product.source === 'community' ? 'community' : 'official',
    authorName:
      product.authorName ||
      (product.source === 'community' ? 'Community Creator' : 'Waney & Co'),
    status:
      product.status === 'pending' || product.status === 'rejected'
        ? product.status
        : 'approved',
    iconUrl: isOldAsset ? STUDIO_ICON_PRESETS[category] : product.iconUrl,
    previewUrl: isOldHero ? HERO_BACKDROP_IMAGE : product.previewUrl,
    screenshots: product.screenshots?.map((s) =>
      s.includes('hero_ecosystem_backdrop_')
        ? HERO_BACKDROP_IMAGE
        : s.includes('icon_')
        ? STUDIO_ICON_PRESETS[category]
        : s
    ),
  };
}

export interface ProductRepository {
  listProducts(): StoreProduct[];
  saveProducts(products: StoreProduct[]): void;
  addProduct(input: ProductInput): StoreProduct[];
  updateProduct(id: string, input: ProductInput): StoreProduct[];
  updateProductStatus(
    id: string,
    status: 'pending' | 'approved' | 'rejected'
  ): StoreProduct[];
  deleteProduct(id: string): StoreProduct[];
  toggleFeatured(id: string): StoreProduct[];
  incrementDownloads(id: string): StoreProduct[];
  resetToDemo(): StoreProduct[];
}

function readFromStorage(): StoreProduct[] {
  if (typeof window === 'undefined') return INITIAL_DEMO_PRODUCTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        let items = parsed.map((item) => upgradeLegacyAsset(item as StoreProduct));
        const seededCommunity = window.localStorage.getItem(COMMUNITY_SEED_FLAG);
        if (!seededCommunity) {
          const existingIds = new Set(items.map((i) => i.id));
          const initialCommunity = INITIAL_DEMO_PRODUCTS.filter(
            (p) => p.source === 'community' && !existingIds.has(p.id)
          );
          if (initialCommunity.length > 0) {
            items = [...items, ...initialCommunity];
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
          }
          window.localStorage.setItem(COMMUNITY_SEED_FLAG, '1');
        }
        return items;
      }
    }

    // Migrate custom items from prior storage versions if present
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      const legacyRaw = window.localStorage.getItem(legacyKey);
      if (legacyRaw) {
        const parsedLegacy = JSON.parse(legacyRaw);
        if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
          const migrated = parsedLegacy.map((item) =>
            upgradeLegacyAsset(item as StoreProduct)
          );
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
          return migrated;
        }
      }
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DEMO_PRODUCTS));
    return INITIAL_DEMO_PRODUCTS;
  } catch {
    return INITIAL_DEMO_PRODUCTS;
  }
}

function writeToStorage(products: StoreProduct[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const localProductRepository: ProductRepository = {
  listProducts(): StoreProduct[] {
    return readFromStorage();
  },

  saveProducts(products: StoreProduct[]): void {
    writeToStorage(products);
  },

  addProduct(input: ProductInput): StoreProduct[] {
    const current = readFromStorage();
    const now = new Date().toISOString();
    const newProduct: StoreProduct = {
      ...input,
      source: input.source ?? 'official',
      authorName: input.authorName ?? 'Waney & Co',
      status: input.status ?? 'approved',
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      downloadsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    const next = [newProduct, ...current];
    writeToStorage(next);
    return next;
  },

  updateProduct(id: string, input: ProductInput): StoreProduct[] {
    const current = readFromStorage();
    const now = new Date().toISOString();

    const next = current.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          ...input,
          updatedAt: now,
        };
      }
      return item;
    });

    writeToStorage(next);
    return next;
  },

  updateProductStatus(
    id: string,
    status: 'pending' | 'approved' | 'rejected'
  ): StoreProduct[] {
    const current = readFromStorage();
    const now = new Date().toISOString();
    const next = current.map((item) =>
      item.id === id ? { ...item, status, updatedAt: now } : item
    );
    writeToStorage(next);
    return next;
  },

  deleteProduct(id: string): StoreProduct[] {
    const current = readFromStorage();
    const next = current.filter((item) => item.id !== id);
    writeToStorage(next);
    return next;
  },

  toggleFeatured(id: string): StoreProduct[] {
    const current = readFromStorage();
    const now = new Date().toISOString();

    const next = current.map((item) => {
      if (item.id === id) {
        return { ...item, isFeatured: !item.isFeatured, updatedAt: now };
      }
      return item;
    });

    writeToStorage(next);
    return next;
  },

  incrementDownloads(id: string): StoreProduct[] {
    const current = readFromStorage();
    const next = current.map((item) => {
      if (item.id === id) {
        return {
          ...item,
          downloadsCount: (item.downloadsCount ?? 0) + 1,
        };
      }
      return item;
    });

    writeToStorage(next);
    return next;
  },

  resetToDemo(): StoreProduct[] {
    writeToStorage(INITIAL_DEMO_PRODUCTS);
    return INITIAL_DEMO_PRODUCTS;
  },
};
