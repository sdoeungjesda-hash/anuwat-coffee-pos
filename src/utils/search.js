import { CATEGORIES } from '../data/menuData';

const CATEGORY_KEYWORDS = {
  coffee: 'coffee cafe espresso phin caffeine កាហ្វេ កាហ្វេហ្វីន',
  milktea: 'milk tea milktea តែទឹកដោះគោ តែដោះគោ',
  pearl: 'pearl boba bubble tapioca milk tea តែគុជ គុជ តែទឹកដោះគោគុជ',
  passion: 'passion fruit passionfruit fresh ផាសិន ផាសិនស្រស់',
  choco: 'chocolate choco cocoa milo សូកូឡា កាកាវ មីឡូ',
  matcha: 'matcha green tea ម៉ាឆា មាឆា ម៉ាត់ឆា',
  soda: 'soda sparkling fizz សូដា',
  lemon: 'lemon lime iced tea citrus តែក្រូចឆ្មា ក្រូចឆ្មា ក្រូចឆ្មារ',
};

// Automatic Khmer <-> English keyword expansion based on Khmer terms in drink names
const TERM_ALIASES = [
  ['ខ្មៅ', 'black americano iced black កាហ្វេខ្មៅ'],
  ['ទឹកដោះគោ', 'milk condensed fresh milk latte ទឹកដោះគោ ដោះគោ'],
  ['ដោះគោ', 'milk condensed fresh milk ទឹកដោះគោ ដោះគោ'],
  ['ស្ករត្នោត', 'brown sugar palm sugar caramel ស្ករត្នោត ត្នោត'],
  ['ឡាតេ', 'latte cafe latte ឡាតេ ឡាតេរ'],
  ['កាពូជីណូ', 'cappuccino capuchino កាពូជីណូ កាពូឈីណូ'],
  ['ដូង', 'coconut fragrant coconut ដូង ដូងក្រអូប'],
  ['ម៉ូកា', 'mocha moka ម៉ូកា មូកា'],
  ['ពងមាន់', 'egg cream custard salted egg គ្រីមពងមាន់ ពងមាន់'],
  ['ឈីស', 'cheese cream macchiato គ្រីមឈីស ឈីស'],
  ['ស្វីតគ្រីម', 'sweet cream ស្វីតគ្រីម គ្រីមផ្អែម'],
  ['គ្រីម', 'cream foam គ្រីម'],
  ['បៃតង', 'green tea thai green បៃតង តែបៃតង'],
  ['ក្រហម', 'red tea thai red thai tea ក្រហម តែក្រហម'],
  ['មេអំបៅ', 'butterfly pea blue pea មេអំបៅ'],
  ['អង្គរលឿង', 'angkor yellow roasted អង្គរលឿង'],
  ['គុជ', 'pearl boba bubble tapioca គុជ គុជខ្មៅ'],
  ['ត្រាវ', 'taro yam ត្រាវ'],
  ['ត្រសក់ស្រូវ', 'melon cantaloupe honeydew ត្រសក់ស្រូវ ត្រសក់'],
  ['ស្ត្រប៊ឺរី', 'strawberry berry ស្ត្រប៊ឺរី ស្ដ្រប៊ឺរី ស្ត្របឺរី'],
  ['ប្លូប៊ឺរី', 'blueberry berry ប្លូប៊ឺរី ប្លូបឺរី'],
  ['ផាសិន', 'passion fruit passionfruit maracuya ផាសិន'],
  ['សូកូឡា', 'chocolate choco cocoa សូកូឡា សូកូឡាត'],
  ['មីឡូ', 'milo malt មីឡូ'],
  ['ម៉ាឆា', 'matcha japanese green tea ម៉ាឆា ម៉ាត់ឆា មាឆា'],
  ['សូដា', 'soda sparkling Italian soda សូដា'],
  ['ប្លូហាវ៉ៃ', 'blue hawaii curacao ប្លូហាវ៉ៃ ហាវ៉ៃ'],
  ['ទឹកឃ្មុំ', 'honey ទឹកឃ្មុំ ឃ្មុំ'],
  ['ក្រូចឆ្មា', 'lemon lime ក្រូចឆ្មា ក្រូចឆ្មារ ក្រូច'],
  ['ម្លិះ', 'jasmine floral ម្លិះ តែម្លិះ'],
  ['ប៉ែស', 'peach ប៉ែស ផ្លែប៉ែស'],
  ['គូលែន', 'lychee litchi គូលែន ផ្លែគូលែន'],
  ['ត្របែក', 'guava pink guava ត្របែក ផ្លែត្របែក'],
  ['កាហ្វេ', 'coffee cafe កាហ្វេ'],
  ['តែ', 'tea តែ'],
];

const CATEGORY_NAME_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name]));

export function normalizeSearchText(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/្ដ/g, '្ត')
    .replace(/ម៉ាត់ឆា|មាឆា/g, 'ម៉ាឆា')
    .replace(/ក្រូចឆ្មារ/g, 'ក្រូចឆ្មា')
    .replace(/បឺរី/g, 'ប៊ឺរី')
    .replace(/កាពូឈីណូ/g, 'កាពូជីណូ')
    .trim();
}

function buildItemSearchBlob(item) {
  const parts = [
    item.name || '',
    item.nameEn || '',
    item.keywords || '',
    item.id || '',
    String(item.price || ''),
    CATEGORY_NAME_MAP[item.categoryId] || '',
    CATEGORY_KEYWORDS[item.categoryId] || '',
  ];

  const rawName = item.name || '';
  for (const [khTerm, aliases] of TERM_ALIASES) {
    if (rawName.includes(khTerm)) {
      parts.push(aliases);
    }
  }

  return normalizeSearchText(parts.join(' '));
}

export function matchesDrinkSearch(item, query) {
  const cleaned = normalizeSearchText(query);
  if (!cleaned) return true;

  const blob = buildItemSearchBlob(item);
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  return tokens.every((tok) => blob.includes(tok));
}
