// The story of Kittens of Cosy Hollow and the pages of the Kitty Book.
// Pages open as the player meets each cat family, shape and trick.

export const STORY_TITLE = 'The kittens of Cosy Hollow';

export const STORY = [
  'Deep under the hill of Cosy Hollow, every cat family has its own snug burrow with a round door in the colour of the family.',
  'One windy morning the kittens ran out to play in the meadow, and a big gust of wind scattered them far from home.',
  'Now the kittens are lost, and bedtime is coming. Can you slide every kitten back to the burrow of its own family?',
];

export type PageKind = 'cat' | 'shape' | 'trick';

export interface Page {
  id: string; // unlock key: cat:<colour index>, shape:<name> or trick:<name>
  kind: PageKind;
  name: string;
  text: string;
}

export const PAGES: Page[] = [
  { id: 'cat:0', kind: 'cat', name: 'Ruby cats', text: 'Ruby cats are brave explorers who always wear a yellow scarf, and they are the first ones at the dinner bowl.' },
  { id: 'cat:1', kind: 'cat', name: 'Marmalade cats', text: 'Marmalade cats have tabby stripes on their foreheads and could nap in a warm sunny spot all day long.' },
  { id: 'cat:2', kind: 'cat', name: 'Butter cats', text: 'Butter cats have freckles on their cheeks, and they giggle at every sunbeam that dances on the floor.' },
  { id: 'cat:3', kind: 'cat', name: 'Clover cats', text: 'Clover cats live by the vegetable garden, and a tiny green sprout grows right on top of their heads.' },
  { id: 'cat:4', kind: 'cat', name: 'Splash cats', text: 'Splash cats are the only cats in Cosy Hollow who love puddles, so there is always a water drop on their heads.' },
  { id: 'cat:5', kind: 'cat', name: 'Blueberry cats', text: 'Blueberry cats have a little star on their foreheads because they love counting the stars before bed.' },
  { id: 'cat:6', kind: 'cat', name: 'Plum cats', text: 'Plum cats wear a tiny moon on their foreheads, and they know the best bedtime stories in Cosy Hollow.' },
  { id: 'cat:7', kind: 'cat', name: 'Bubblegum cats', text: 'Bubblegum cats have a heart on their foreheads, and they give the softest nose boops of all.' },
  { id: 'cat:8', kind: 'cat', name: 'Calico cats', text: 'Calico cats wear three colours at once, so they never have to choose a favourite.' },
  { id: 'cat:9', kind: 'cat', name: 'Tuxedo cats', text: 'Tuxedo cats are always dressed for a party, with a white bib and four white socks.' },

  { id: 'shape:mono', kind: 'shape', name: 'Kitten', text: 'A kitten has big round eyes and a fuzzy tuft of hair, and it is small enough to slide anywhere.' },
  { id: 'shape:bar2', kind: 'shape', name: 'Long cat', text: 'A long cat is as long as two kittens and always stretches its front paws out in front.' },
  { id: 'shape:bar3', kind: 'shape', name: 'Extra-long cat', text: 'An extra-long cat wears a collar with a golden bell and needs a wide path, so clear the way first.' },
  { id: 'shape:L3', kind: 'shape', name: 'Corner cat', text: 'A corner cat curls around a corner and tucks its tail in, which makes it a handy helper.' },
  { id: 'shape:L4', kind: 'shape', name: 'Tall corner cat', text: 'A tall corner cat wears a pink bow and stands on its tiptoes to peek over the grass.' },
  { id: 'shape:T4', kind: 'shape', name: 'Hug cat', text: 'A hug cat holds both paws wide open, ready to give everybody a hug.' },
  { id: 'shape:sq', kind: 'shape', name: 'Fluffy cat', text: 'A fluffy cat is covered in soft fur from ears to toes, and it is the cuddliest cat in Cosy Hollow.' },

  { id: 'trick:stone', kind: 'trick', name: 'Stones', text: 'Stones never move, so a sliding cat always stops right in front of them.' },
  { id: 'trick:close', kind: 'trick', name: 'Closing doors', text: 'When a whole family is home, they close their burrow door, and other cats can walk over it.' },
  { id: 'trick:axis', kind: 'trick', name: 'Stripy cats', text: 'Stripy cats only slide the way their stripes go, either side to side or up and down.' },
  { id: 'trick:sleep', kind: 'trick', name: 'Sleepy cats', text: 'Sleepy cats nap until enough friends are home, and the number shows how many they are waiting for.' },
  { id: 'trick:lock', kind: 'trick', name: 'Locks and keys', text: 'A locked cat waits for the golden key, and any cat that slides over the key sets it free.' },
];

export const KIND_TITLES: Record<PageKind, string> = {
  cat: 'Cat families',
  shape: 'Cat shapes',
  trick: 'Tricks',
};
