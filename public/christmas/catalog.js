export const numbers = ['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
const make = (kind,a,b,id) => ({kind,a,b,id,answer:kind==='train'?a-b:a+b});
export const tasks = [
  make('train',4,2,'train-4-2'),make('train',5,2,'train-5-2'),make('train',6,2,'train-6-2'),make('train',7,3,'train-7-3'),make('train',8,3,'train-8-3'),make('train',9,4,'train-9-4'),
  make('gifts',1,2,'gifts-1-2'),make('gifts',2,2,'gifts-2-2'),make('gifts',2,3,'gifts-2-3'),make('gifts',3,3,'gifts-3-3'),make('gifts',3,4,'gifts-3-4'),make('gifts',4,4,'gifts-4-4'),
  make('toys',1,2,'toys-1-2'),make('toys',2,2,'toys-2-2'),make('toys',2,3,'toys-2-3'),make('toys',3,3,'toys-3-3'),make('toys',3,4,'toys-3-4'),make('toys',4,4,'toys-4-4'),
  {...make('toys',2,3,'cars-2-3'),pair:'cars'}, {...make('toys',3,2,'cars-3-2'),pair:'cars'}, {...make('toys',3,3,'cars-3-3'),pair:'cars'},
  {...make('toys',2,3,'treats-2-3'),pair:'treats'}, {...make('toys',3,2,'treats-3-2'),pair:'treats'}, {...make('toys',3,3,'treats-3-3'),pair:'treats'}
];
tasks.push(make('train',10,4,'train-10-4'),make('train',9,3,'train-9-3'),make('gifts',4,5,'gifts-4-5'),make('gifts',5,4,'gifts-5-4'),make('gifts',5,5,'gifts-5-5'),make('gifts',3,6,'gifts-3-6'),make('toys',4,5,'toys-4-5'),make('toys',5,4,'toys-5-4'),make('toys',5,5,'toys-5-5'),{...make('toys',4,5,'cars-4-5'),pair:'cars'});
for(const [a,b,c] of [[1,1,1],[1,1,2],[1,2,1],[2,1,1],[1,2,2],[2,1,2],[2,2,1],[1,1,3],[1,2,3],[2,2,2],[1,3,3],[2,2,3],[2,3,3],[2,2,4],[3,3,3],[2,3,4],[3,3,4],[2,4,4]])tasks.push({kind:'three',a,b,c,id:`three-${a}-${b}-${c}`,answer:a+b+c});
export function question(t){const a=numbers[t.a],b=numbers[t.b]; if(t.kind==='train') return `The train needs ${a} carriages. The elves built ${b}. How many more carriages do they need?`; if(t.kind==='gifts') return `One elf wrapped ${a} presents. Another wrapped ${b}. How many presents altogether?`; if(t.kind==='three')return `Three elves wrapped presents. One wrapped ${a}, another wrapped ${b}, and the last wrapped ${numbers[t.c]}. How many presents altogether?`; if(t.pair==='cars')return `The elves made ${a} cars and ${b} teddy bears. How many toys altogether?`; if(t.pair==='treats')return `The elves made ${a} lollipops and ${b} cookies. How many treats altogether?`; return `The elves need ${a} ${t.a===1?'train':'trains'} for boys and ${b} dolls for girls. How many toys altogether?`;}
export const trainCheckId=t=>`check-${t.id}`;
export const trainCheckQuestion=t=>`So, ${numbers[t.b]} and ${numbers[t.answer]} carriages make how many altogether?`;
export const lines = {
 welcome:'Welcome to the Christmas workshop! Can you help the elves get the presents ready?',
 wrong:'Let’s have another look. You can count the toys!',
 giftButtonWrong:'Let’s try again. Tap the gift if you want to count the presents.',
 help:'Let’s count the pieces together. Take your time.',
 praise1:'Wonderful! The elves are getting ready for Christmas!',
 praise2:'Hooray! The children can’t wait for their gifts!',
 praise3:'Lovely work! Another toy is ready for Christmas!',
 praise4:'You did it! The workshop is full of Christmas cheer!',
 praise5:'Brilliant! The elves make a great team with you!',
 finish:'You helped the elves make ten Christmas surprises! Merry Christmas!',
};
export const defaultSettings={warmup:3,max:10,threeElf:2,threeMin:3,threeMax:5,giftHint:'wrong'};
export function normalizeSettings(s={}){const bounded=(value,fallback)=>Number.isInteger(Number(value))&&value!==null&&value!==''?Math.max(3,Math.min(10,Number(value))):fallback;const threeMax=bounded(s.threeMax,5);return {warmup:s.warmup===0?0:3,max:Number.isInteger(Number(s.max))?Math.max(5,Math.min(10,Number(s.max))):10,threeElf:[0,1,2].includes(Number(s.threeElf))?Number(s.threeElf):2,threeMin:Math.min(bounded(s.threeMin,3),threeMax),threeMax,giftHint:s.giftHint==='button'?'button':'wrong'};}
function shuffle(items,random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;}
export function optionsFor(t,random=Math.random,max=10){const limit=Math.max(4,max,t.answer);const pool=shuffle(Array.from({length:limit},(_,i)=>i+1).filter(n=>n!==t.answer),random);return shuffle([t.answer,...pool.slice(0,3)],random);}
export function makeLesson(random=Math.random,settings=defaultSettings){const {warmup,max,threeElf,threeMin,threeMax}=normalizeSettings(settings);const used=new Set();const result=[];const total=t=>t.kind==='train'?t.a:t.answer;const pick=pool=>{const choices=shuffle(pool.filter(t=>!used.has(t.id)),random);const t=choices[0];if(t)used.add(t.id);return t;};const usual=tasks.filter(t=>t.kind!=='three');for(let i=0;i<warmup;i++){const kind=['train','gifts','toys'][i];result.push(pick(usual.filter(t=>t.kind===kind&&total(t)<=5)));}const threeSlots=shuffle(Array.from({length:10-warmup},(_,i)=>warmup+i),random).slice(0,threeElf);for(let i=warmup;i<10;i++){let t;if(threeSlots.includes(i)){const pool=tasks.filter(t=>t.kind==='three'&&t.answer>=threeMin&&t.answer<=threeMax);t=pick(pool)||shuffle(pool,random)[0];}else {const preferred=['train','gifts','toys'][i%3];const hard=usual.filter(t=>total(t)>5&&total(t)<=max);t=pick(hard.filter(t=>t.kind===preferred))||pick(hard)||pick(usual.filter(t=>total(t)<=max));}result.push(t);}return result;}
