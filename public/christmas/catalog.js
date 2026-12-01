export const numbers = ['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
const make = (kind,a,b,id) => ({kind,a,b,id,answer:kind==='train'?a-b:a+b});
export const tasks = [
  make('train',4,2,'train-4-2'),make('train',5,2,'train-5-2'),make('train',6,2,'train-6-2'),make('train',7,3,'train-7-3'),make('train',8,3,'train-8-3'),make('train',9,4,'train-9-4'),
  make('gifts',1,2,'gifts-1-2'),make('gifts',2,2,'gifts-2-2'),make('gifts',2,3,'gifts-2-3'),make('gifts',3,3,'gifts-3-3'),make('gifts',3,4,'gifts-3-4'),make('gifts',4,4,'gifts-4-4'),
  make('toys',1,2,'toys-1-2'),make('toys',2,2,'toys-2-2'),make('toys',2,3,'toys-2-3'),make('toys',3,3,'toys-3-3'),make('toys',3,4,'toys-3-4'),make('toys',4,4,'toys-4-4'),
  {...make('toys',2,3,'cars-2-3'),pair:'cars'}, {...make('toys',3,2,'cars-3-2'),pair:'cars'}, {...make('toys',3,3,'cars-3-3'),pair:'cars'},
  {...make('toys',2,3,'treats-2-3'),pair:'treats'}, {...make('toys',3,2,'treats-3-2'),pair:'treats'}, {...make('toys',3,3,'treats-3-3'),pair:'treats'}
];
export function question(t){const a=numbers[t.a],b=numbers[t.b]; if(t.kind==='train') return `The train needs ${a} carriages. The elves built ${b}. How many more carriages do they need?`; if(t.kind==='gifts') return `One elf wrapped ${a} presents. Another wrapped ${b}. How many presents altogether?`; if(t.pair==='cars')return `The elves made ${a} cars and ${b} teddy bears. How many toys altogether?`; if(t.pair==='treats')return `The elves made ${a} lollipops and ${b} cookies. How many treats altogether?`; return `The elves need ${a} ${t.a===1?'train':'trains'} for boys and ${b} dolls for girls. How many toys altogether?`;}
export const trainCheckId=t=>`check-${t.id}`;
export const trainCheckQuestion=t=>`So, ${numbers[t.b]} and ${numbers[t.answer]} carriages make how many altogether?`;
export const lines = {
 welcome:'Welcome to the Christmas workshop! Can you help the elves get the presents ready?',
 wrong:'Let’s have another look. You can count the toys!',
 help:'Let’s count the pieces together. Take your time.',
 praise1:'Wonderful! The elves are getting ready for Christmas!',
 praise2:'Hooray! The children can’t wait for their gifts!',
 praise3:'Lovely work! Another toy is ready for Christmas!',
 praise4:'You did it! The workshop is full of Christmas cheer!',
 praise5:'Brilliant! The elves make a great team with you!',
 finish:'You helped the elves make ten Christmas surprises! Merry Christmas!',
};
export function optionsFor(t,random=Math.random){const pool=Array.from({length:10},(_,i)=>i+1).filter(n=>n!==t.answer);pool.sort(()=>random()-.5);return [t.answer,...pool.slice(0,3)].sort(()=>random()-.5);}
export function makeLesson(random=Math.random){let groups=['train','gifts','toys'].map(kind=>tasks.filter(t=>t.kind===kind).sort(()=>random()-.5));return Array.from({length:10},(_,i)=>groups[i%3].shift());}
