import type { Cocktail, Spirit } from '../../shared/types';

type Shape = 'martini' | 'coupe' | 'rocks' | 'highball';

const SHAPES: Record<Shape, { glass: string; liquid: string }> = {
  martini: { glass: 'M3 5h22L14 16.5zM14 16.5V24M9 24.5h10', liquid: 'M6.3 8.5h15.4L14 16.5z' },
  coupe: {
    glass: 'M4 5h20c0 7-4.4 11-10 11S4 12 4 5zM14 16v8M9 24.5h10',
    liquid: 'M4.6 8.5h18.8C22.2 13.4 18.5 16 14 16S5.8 13.4 4.6 8.5z',
  },
  rocks: { glass: 'M5.5 7h17L21 23.5H7z', liquid: 'M6 12h16l-1 11.5H7z' },
  highball: { glass: 'M8 3.5h12L19 24.5H9z', liquid: 'M8.3 9h11.4L19 24.5H9z' },
};

const DRINKS: Record<string, [Shape, string]> = {
  'uptown-rocks': ['rocks', '#f5b083'],
  bramble: ['rocks', '#8e3f74'],
  vesper: ['martini', '#e6dc9c'],
  aviation: ['coupe', '#a99bd8'],
  'gin-basil-smash': ['rocks', '#93bf5a'],
  'raspberry-ginger-gimlet': ['coupe', '#e2557c'],
  'lemon-drop': ['martini', '#f6d743'],
  cosmopolitan: ['martini', '#e8607f'],
  'midnight-passion-martini': ['coupe', '#f2a32c'],
  'espresso-martini': ['martini', '#6b4330'],
  'amaretto-sour': ['rocks', '#dd9440'],
  margarita: ['coupe', '#cddc6b'],
  'pineapple-margarita': ['coupe', '#f4cd4a'],
  'blackberry-margarita': ['coupe', '#74386f'],
  'pomegranate-margarita': ['coupe', '#c92f4d'],
  'mai-tai': ['rocks', '#e98336'],
  'whiskey-sour': ['rocks', '#e8b24a'],
  'long-island-iced-tea': ['highball', '#a8683a'],
  hurricane: ['highball', '#ef6f3e'],
  sidecar: ['coupe', '#e9a548'],
  'old-fashioned': ['rocks', '#c26a28'],
  manhattan: ['martini', '#9c3826'],
};

const BY_SPIRIT: Record<Spirit, [Shape, string]> = {
  gin: ['coupe', '#a8cfa0'],
  vodka: ['martini', '#b9cbe0'],
  tequila: ['coupe', '#dccb62'],
  rum: ['highball', '#e0905a'],
  whisky: ['rocks', '#c98238'],
  mixed: ['highball', '#c394bd'],
};

export function Glass({ cocktail }: { cocktail: Pick<Cocktail, 'id' | 'spirit'> }) {
  const [shape, colour] = DRINKS[cocktail.id] ?? BY_SPIRIT[cocktail.spirit];
  return (
    <svg className="glass" viewBox="0 0 28 28" aria-hidden="true">
      <path d={SHAPES[shape].liquid} fill={colour} />
      <path
        d={SHAPES[shape].glass}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
