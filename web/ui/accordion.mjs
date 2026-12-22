import{renderMarkup}from'./render.mjs';
import{escapeUI}from'./primitives.mjs';
// The display:contents host retains React event ownership while the Accordion
// itself participates in the surrounding game layout.
export function createAccordion({parent,className='',markup='',open=false,existingHost}){
 const host=existingHost??document.createElement('div');host.className='ui-accordion-host';host.style.display='contents';
 renderMarkup(host,`<details data-ui-accordion class="${escapeUI(className)}" ${open?'open':''}>${markup}</details>`);
 if(host.parentElement!==parent)parent.append(host);
 return host.firstElementChild;
}
