// The fort publishes one live picture for the selected form. Its uploaded
// previewKey is authoritative; picture dimensions do not identify a live source.
export function fortPreviewSources(units,uploadedRects){
 const ready=unit=>Number(!!uploadedRects?.has(unit.previewKey??unit.id));
 return [...units||[]].sort((a,b)=>ready(a)-ready(b));
}
