// Native fort cards are 100×120. A previously opened creature window can
// leave a second 100×130 preview of the same creature in the published list.
export function fortPreviewSources(units){
 const cards=new Map();
 for(const unit of units||[])if(unit.preview?.w===100&&unit.preview?.h===120&&!cards.has(unit.id))cards.set(unit.id,unit);
 return (units||[]).filter(unit=>!cards.has(unit.id)||cards.get(unit.id)===unit);
}
