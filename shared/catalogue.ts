import type { Spirit } from './types';

export interface CatalogueEntry {
  id: string;
  name: string;
  spirit: Spirit;
  description: string;
  sweeter: boolean;
  spiritsNote?: string;
}

export const CATALOGUE: CatalogueEntry[] = [
  {
    id: 'uptown-rocks',
    name: 'Uptown Rocks',
    spirit: 'gin',
    description: 'Peach and lemon with a gentle hint of cilantro',
    sweeter: false,
  },
  {
    id: 'bramble',
    name: 'Bramble',
    spirit: 'gin',
    description: 'Sweet yet tart blackberry, lemon and delicate floral notes',
    sweeter: false,
  },
  {
    id: 'vesper',
    name: 'Vesper',
    spirit: 'gin',
    description: 'Elegant martini balancing bitter, sweet and herbal flavours',
    sweeter: false,
    spiritsNote: 'Gin & vodka',
  },
  {
    id: 'aviation',
    name: 'Aviation',
    spirit: 'gin',
    description: 'Bright, floral and slightly sweet, with violet, maraschino and lemon',
    sweeter: false,
  },
  {
    id: 'gin-basil-smash',
    name: 'Gin Basil Smash',
    spirit: 'gin',
    description: 'Zesty citrus and fresh basil, garden-fresh and refreshing',
    sweeter: false,
  },
  {
    id: 'raspberry-ginger-gimlet',
    name: 'Raspberry Ginger Gimlet',
    spirit: 'gin',
    description: 'Sweet raspberry and lime with a tangy ginger zing',
    sweeter: true,
  },
  {
    id: 'lemon-drop',
    name: 'Lemon Drop',
    spirit: 'vodka',
    description: 'Sweet and tart, like a lemon candy',
    sweeter: true,
  },
  {
    id: 'cosmopolitan',
    name: 'Cosmopolitan',
    spirit: 'vodka',
    description: 'Tart cranberry balanced with lime and sweet orange',
    sweeter: false,
  },
  {
    id: 'midnight-passion-martini',
    name: 'Midnight Passion Martini',
    spirit: 'vodka',
    description: 'Juicy passion fruit, zesty lime and a hint of vanilla',
    sweeter: true,
  },
  {
    id: 'espresso-martini',
    name: 'Espresso Martini',
    spirit: 'vodka',
    description: 'Smooth and sippable, with rich espresso and bold coffee liqueur',
    sweeter: false,
  },
  {
    id: 'amaretto-sour',
    name: 'Amaretto Sour',
    spirit: 'vodka',
    description: 'Nutty almond and orange citrus, dessert cocktail',
    sweeter: true,
  },
  {
    id: 'margarita',
    name: 'Margarita',
    spirit: 'tequila',
    description: 'Classic lemon and lime, sweet and sour',
    sweeter: false,
  },
  {
    id: 'pineapple-margarita',
    name: 'Pineapple Margarita',
    spirit: 'tequila',
    description: 'Juicy pineapple and tart lime, balanced with coconut and orange',
    sweeter: true,
  },
  {
    id: 'blackberry-margarita',
    name: 'Blackberry Margarita',
    spirit: 'tequila',
    description: 'Sweet, slightly tart blackberry with a hint of honeyed fig',
    sweeter: false,
  },
  {
    id: 'pomegranate-margarita',
    name: 'Pomegranate Margarita',
    spirit: 'tequila',
    description: 'Sweet, jammy pomegranate with a splash of lime and orange',
    sweeter: false,
  },
  {
    id: 'mai-tai',
    name: 'Mai Tai',
    spirit: 'rum',
    description: 'Bright lime, tart pineapple and smooth almond',
    sweeter: false,
  },
  {
    id: 'hurricane',
    name: 'Hurricane',
    spirit: 'rum',
    description: 'Sweet and fruity passion fruit and orange, balanced with lime',
    sweeter: true,
  },
  {
    id: 'whiskey-sour',
    name: 'Whiskey Sour',
    spirit: 'whisky',
    description: 'Smooth balance of sweet and sour, with vanilla, lemon and orange',
    sweeter: false,
  },
  {
    id: 'sidecar',
    name: 'Sidecar',
    spirit: 'whisky',
    description: 'Tart lemon meets sweet orange liqueur',
    sweeter: false,
  },
  {
    id: 'old-fashioned',
    name: 'Old Fashioned',
    spirit: 'whisky',
    description: 'Spirit-forward, bitter and sweet, with oak and orange',
    sweeter: false,
  },
  {
    id: 'manhattan',
    name: 'Manhattan',
    spirit: 'whisky',
    description: 'Bold yet smooth, with rich sweet vermouth and bitters',
    sweeter: false,
  },
  {
    id: 'long-island-iced-tea',
    name: 'Long Island Iced Tea',
    spirit: 'mixed',
    description: 'Cola notes with bitter and sweet citrus',
    sweeter: false,
    spiritsNote: 'Vodka, tequila & rum',
  },
];

export const SEEDED_AT = '2024-01-01T00:00:00.000Z';
