export const CATEGORIES = [
  { id: 'all', name: 'ទាំងអស់', color: '#5D3A24' },
  { id: 'bestseller', name: '⭐ ពេញនិយម', color: '#C87D44' },
  { id: 'coffee', name: 'ប្រភេទកាហ្វេហ្វីន', color: '#7C4D30' },
  { id: 'milktea', name: 'ប្រភេទតែទឹកដោះគោ', color: '#C58B59' },
  { id: 'pearl', name: 'ប្រភេទតែទឹកដោះគោគុជ', color: '#A36A3E' },
  { id: 'passion', name: 'ប្រភេទផាសិនស្រស់', color: '#D99B26' },
  { id: 'choco', name: 'ប្រភេទសូកូឡា', color: '#5A3624' },
  { id: 'matcha', name: 'ប្រភេទម៉ាឆា', color: '#5E8C42' },
  { id: 'soda', name: 'ប្រភេទសូដា', color: '#2F89B0' },
  { id: 'lemon', name: 'ប្រភេទតែក្រូចឆ្មា', color: '#6F9940' },
];

export const INITIAL_MENU_ITEMS = [
  // ប្រភេទកាហ្វេហ្វីន (10)
  { id: 'coffee-01', categoryId: 'coffee', name: 'កាហ្វេខ្មៅទឹកកក', price: 2500, image: '/images/drinks/coffee-01.png', available: true },
  { id: 'coffee-02', categoryId: 'coffee', name: 'កាហ្វេទឹកដោះគោ', price: 3000, image: '/images/drinks/coffee-02.png', available: true },
  { id: 'coffee-03', categoryId: 'coffee', name: 'កាហ្វេស្ករត្នោត', price: 3000, image: '/images/drinks/coffee-03.png', available: true },
  { id: 'coffee-04', categoryId: 'coffee', name: 'កាហ្វេឡាតេ', price: 3000, image: '/images/drinks/coffee-04.png', available: true },
  { id: 'coffee-05', categoryId: 'coffee', name: 'កាហ្វេកាពូជីណូ', price: 4000, image: '/images/drinks/coffee-05.png', available: true },
  { id: 'coffee-06', categoryId: 'coffee', name: 'កាហ្វេដូងក្រអូប', price: 4000, image: '/images/drinks/coffee-06.png', available: true },
  { id: 'coffee-07', categoryId: 'coffee', name: 'កាហ្វេម៉ូកា', price: 4000, image: '/images/drinks/coffee-07.png', available: true },
  { id: 'coffee-08', categoryId: 'coffee', name: 'កាហ្វេគ្រីមពងមាន់', price: 5000, image: '/images/drinks/coffee-08.png', available: true },
  { id: 'coffee-09', categoryId: 'coffee', name: 'កាហ្វេគ្រីមឈីស', price: 5000, image: '/images/drinks/coffee-09.png', available: true },
  { id: 'coffee-10', categoryId: 'coffee', name: 'កាហ្វេដូងគ្រីម', price: 5000, image: '/images/drinks/coffee-10.png', available: true },

  // ប្រភេទតែទឹកដោះគោ (4)
  { id: 'milktea-01', categoryId: 'milktea', name: 'តែបៃតងដោះគោ', price: 3000, image: '/images/drinks/milktea-01.png', available: true },
  { id: 'milktea-02', categoryId: 'milktea', name: 'តែក្រហមដោះគោ', price: 3000, image: '/images/drinks/milktea-02.png', available: true },
  { id: 'milktea-03', categoryId: 'milktea', name: 'តែមេអំបៅដោះគោ', price: 3000, image: '/images/drinks/milktea-03.png', available: true },
  { id: 'milktea-04', categoryId: 'milktea', name: 'តែទឹកដោះគោអង្គរលឿង', price: 4000, image: '/images/drinks/milktea-04.png', available: true },

  // ប្រភេទតែទឹកដោះគោគុជ (7)
  { id: 'pearl-01', categoryId: 'pearl', name: 'តែគុជទឹកដោះគោ', price: 4000, image: '/images/drinks/pearl-01.png', available: true },
  { id: 'pearl-02', categoryId: 'pearl', name: 'តែគុជស្ករត្នោត', price: 4000, image: '/images/drinks/pearl-02.png', available: true },
  { id: 'pearl-03', categoryId: 'pearl', name: 'តែគុជត្រាវ', price: 4000, image: '/images/drinks/pearl-03.png', available: true },
  { id: 'pearl-04', categoryId: 'pearl', name: 'តែគុជត្រសក់ស្រូវ', price: 4000, image: '/images/drinks/pearl-04.png', available: true },
  { id: 'pearl-05', categoryId: 'pearl', name: 'តែគុជស្ត្រប៊ឺរី', price: 4000, image: '/images/drinks/pearl-05.png', available: true },
  { id: 'pearl-06', categoryId: 'pearl', name: 'តែគុជសូកូឡា', price: 4000, image: '/images/drinks/pearl-06.png', available: true },
  { id: 'pearl-07', categoryId: 'pearl', name: 'តែគុជម៉ាឆា', price: 4000, image: '/images/drinks/pearl-07.png', available: true },

  // ប្រភេទផាសិនស្រស់ (5)
  { id: 'passion-01', categoryId: 'passion', name: 'ផាសិនដោះគោ', price: 3000, image: '/images/drinks/passion-01.png', available: true },
  { id: 'passion-02', categoryId: 'passion', name: 'ផាសិនស្រស់', price: 4000, image: '/images/drinks/passion-02.png', available: true },
  { id: 'passion-03', categoryId: 'passion', name: 'ផាសិនស្វីតគ្រីម', price: 5000, image: '/images/drinks/passion-03.png', available: true },
  { id: 'passion-04', categoryId: 'passion', name: 'ផាសិនគ្រីមពងមាន់', price: 5000, image: '/images/drinks/passion-04.png', available: true },
  { id: 'passion-05', categoryId: 'passion', name: 'ផាសិនគ្រីមឈីស', price: 5000, image: '/images/drinks/passion-05.png', available: true },

  // ប្រភេទសូកូឡា (4)
  { id: 'choco-01', categoryId: 'choco', name: 'សូកូឡាដោះគោ', price: 4000, image: '/images/drinks/choco-01.png', available: true },
  { id: 'choco-02', categoryId: 'choco', name: 'សូកូឡាដូងក្រអូប', price: 4500, image: '/images/drinks/choco-02.png', available: true },
  { id: 'choco-03', categoryId: 'choco', name: 'សូកូឡាគ្រីមដូងក្រអូប', price: 5000, image: '/images/drinks/choco-03.png', available: true },
  { id: 'choco-04', categoryId: 'choco', name: 'មីឡូទឹកដោះគោ', price: 4000, image: '/images/drinks/choco-04.png', available: true },

  // ប្រភេទម៉ាឆា (7)
  { id: 'matcha-01', categoryId: 'matcha', name: 'ម៉ាឆាឡាតេ', price: 4000, image: '/images/drinks/matcha-01.png', available: true },
  { id: 'matcha-02', categoryId: 'matcha', name: 'ម៉ាឆាដូងក្រអូប', price: 4500, image: '/images/drinks/matcha-02.png', available: true },
  { id: 'matcha-03', categoryId: 'matcha', name: 'ម៉ាឆាស្ត្រប៊ឺរី', price: 4500, image: '/images/drinks/matcha-03.png', available: true },
  { id: 'matcha-04', categoryId: 'matcha', name: 'ម៉ាឆាប្លូប៊ឺរី', price: 4500, image: '/images/drinks/matcha-04.png', available: true },
  { id: 'matcha-05', categoryId: 'matcha', name: 'ម៉ាឆាដូងក្រអូបគ្រីម', price: 5000, image: '/images/drinks/matcha-05.png', available: true },
  { id: 'matcha-06', categoryId: 'matcha', name: 'ម៉ាឆាគ្រីមពងមាន់', price: 5000, image: '/images/drinks/matcha-06.png', available: true },
  { id: 'matcha-07', categoryId: 'matcha', name: 'ម៉ាឆាគ្រីមឈីស', price: 5000, image: '/images/drinks/matcha-07.png', available: true },

  // ប្រភេទសូដា (5)
  { id: 'soda-01', categoryId: 'soda', name: 'ផាសិនសូដា', price: 4000, image: '/images/drinks/soda-01.png', available: true },
  { id: 'soda-02', categoryId: 'soda', name: 'ប្លូប៊ឺរីសូដា', price: 4000, image: '/images/drinks/soda-02.png', available: true },
  { id: 'soda-03', categoryId: 'soda', name: 'ស្ត្រប៊ឺរីសូដា', price: 4000, image: '/images/drinks/soda-03.png', available: true },
  { id: 'soda-04', categoryId: 'soda', name: 'ប្លូហាវ៉ៃសូដា', price: 4000, image: '/images/drinks/soda-04.png', available: true },
  { id: 'soda-05', categoryId: 'soda', name: 'ទឹកឃ្មុំសូដា', price: 5000, image: '/images/drinks/soda-05.png', available: true },

  // ប្រភេទតែក្រូចឆ្មា (12)
  { id: 'lemon-01', categoryId: 'lemon', name: 'តែក្រហមក្រូចឆ្មា', price: 3000, image: '/images/drinks/lemon-01.png', available: true },
  { id: 'lemon-02', categoryId: 'lemon', name: 'តែបៃតងក្រូចឆ្មា', price: 3000, image: '/images/drinks/lemon-02.png', available: true },
  { id: 'lemon-03', categoryId: 'lemon', name: 'តែមេអំបៅក្រូចឆ្មា', price: 3000, image: '/images/drinks/lemon-03.png', available: true },
  { id: 'lemon-04', categoryId: 'lemon', name: 'តែផាសិនក្រូចឆ្មា', price: 4000, image: '/images/drinks/lemon-04.png', available: true },
  { id: 'lemon-05', categoryId: 'lemon', name: 'តែម្លិះក្រូចឆ្មា', price: 4000, image: '/images/drinks/lemon-05.png', available: true },
  { id: 'lemon-06', categoryId: 'lemon', name: 'តែប៉ែសក្រូចឆ្មា', price: 4000, image: '/images/drinks/lemon-06.png', available: true },
  { id: 'lemon-07', categoryId: 'lemon', name: 'តែគូលែនក្រូចឆ្មា', price: 4000, image: '/images/drinks/lemon-07.png', available: true },
  { id: 'lemon-08', categoryId: 'lemon', name: 'តែត្របែកក្រូចឆ្មា', price: 4000, image: '/images/drinks/lemon-08.png', available: true },
  { id: 'lemon-09', categoryId: 'lemon', name: 'តែស្ត្រប៊ឺរីក្រូចឆ្មា', price: 4000, image: '/images/drinks/lemon-09.png', available: true },
  { id: 'lemon-10', categoryId: 'lemon', name: 'តែប្លូប៊ឺរីក្រូចឆ្មា', price: 4000, image: '/images/drinks/lemon-10.png', available: true },
  { id: 'lemon-11', categoryId: 'lemon', name: 'តែទឹកឃ្មុំក្រូចឆ្មា', price: 4000, image: '/images/drinks/lemon-11.png', available: true },
  { id: 'lemon-12', categoryId: 'lemon', name: 'តែផាសិនទឹកឃ្មុំក្រូចឆ្មា', price: 5000, image: '/images/drinks/lemon-12.png', available: true },
];

export const BEST_SELLER_IDS = [
  'coffee-02',
  'coffee-03',
  'coffee-08',
  'pearl-01',
  'passion-02',
  'matcha-01',
  'matcha-05',
  'lemon-11',
];

export const SIZE_OPTIONS = [
  { id: 'S', label: 'S (តូច)', priceDelta: -500 },
  { id: 'M', label: 'M (ធម្មតា)', priceDelta: 0 },
  { id: 'L', label: 'L (ធំ)', priceDelta: 1000 },
];

export const SERVING_OPTIONS = [
  { id: 'iced', label: 'ទឹកកក', priceDelta: 0 },
  { id: 'hot', label: 'ក្ដៅ', priceDelta: 0 },
  { id: 'frappe', label: 'ក្រឡុក', priceDelta: 1000 },
];

export const SWEETNESS_OPTIONS = [
  { id: '0', label: '0% (មិនផ្អែម)' },
  { id: '25', label: '25% (ផ្អែមតិច)' },
  { id: '50', label: '50% (ល្មម)' },
  { id: '75', label: '75% (ផ្អែមបង្គួរ)' },
  { id: '100', label: '100% (ធម្មតា)' },
];

export const ICE_OPTIONS = [
  { id: 'less', label: 'ទឹកកកតិច' },
  { id: 'normal', label: 'ទឹកកកធម្មតា' },
  { id: 'more', label: 'ទឹកកកច្រើន' },
  { id: 'separate', label: 'ដាក់ទឹកកកដោយឡែក' },
];

export const TOPPING_OPTIONS = [
  { id: 'pearl', name: 'គុជខ្មៅ', price: 1000 },
  { id: 'cheese', name: 'គ្រីមឈីស', price: 1500 },
  { id: 'eggcream', name: 'គ្រីមពងមាន់', price: 1500 },
  { id: 'jelly', name: 'ចាហួយស្វិត', price: 1000 },
];

export const DEFAULT_SETTINGS = {
  shopNameKh: 'អនុវត្តន៍ កាហ្វេ',
  shopNameEn: 'AKNUWAT COFFEE',
  phone: '012 345 678',
  address: 'ភ្នំពេញ, កម្ពុជា',
  exchangeRate: 4000,
  khqrImage: '',
  khqrAccountName: 'AKNUWAT COFFEE',
  khqrAccountNumber: '000 123 456',
  loyaltyTargetCups: 10,
  telegramBotToken: '9239895870:AAFzdeJyXOruzX3eDdY8EZ_gk4lNXyHg91U',
  telegramChatId: '-5300749598',
};
