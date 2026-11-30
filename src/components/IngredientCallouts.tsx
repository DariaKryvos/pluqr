// `slot` picks the position on screen (.ingredient-1 … -6); slot 4 is left empty on purpose.
const callouts = [
 {name:'Spliterwtenmelk',kind:'peas',detail:'De plantaardige basis',slot:1},
 {name:'Maïszetmeel & rijstmeel',kind:'flour',detail:'Voor een zachte binnenkant',slot:2},
 {name:'Appel & kaneel',kind:'apple',detail:'Een warme, vertrouwde smaak',slot:3},
 {name:'Zonnebloemolie',kind:'oil',detail:'Biologisch',slot:5},
 {name:'Psylliumvezel',kind:'fibre',detail:'Gemalen vlozaadvezel',slot:6},
];
export default function IngredientCallouts(){
 return <div lang="nl" className="ingredients ingredient-orbit"><div className="ingredient-intro"><p className="scene-eyebrow">Het geheim zit vanbinnen</p><h2>De anatomie<br/><span className="story-gold-accent">van heerlijkheid.</span></h2></div>{callouts.map(item=><div className={`ingredient ingredient-${item.slot}`} key={item.name}><span className={`ingredient-photo ingredient-photo-${item.kind}`} aria-hidden="true"/><div><span className="ingredient-name">{item.name}</span><span className="ingredient-description">{item.detail}</span></div></div>)}</div>;
}
