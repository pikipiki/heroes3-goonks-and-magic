import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {ThemeProvider} from '@mui/material/styles';
import {RadarChart} from '@mui/x-charts/RadarChart';
import {heroesTheme} from './theme.mjs';
import {kingdomRadarHeight,kingdomRadarLabel} from '../browser/kingdom-radar-labels.mjs';
import {readMessage} from '../i18n/messages.ts';
const radarMetricLabels = [
 ['thievesGuild.woodAndOre', 'thievesGuild.radarWoodAndOre'],
 ['thievesGuild.rareResources', 'thievesGuild.radarRareResources'],
 ['thievesGuild.armyStrength', 'thievesGuild.radarArmyStrength'],
 ['thievesGuild.dailyIncome', 'thievesGuild.radarDailyIncome'],
];
const localizedRadarLabels = ['en', 'fr'].flatMap(language =>
 radarMetricLabels.map(([metric, caption]) =>
  [readMessage(metric, language), readMessage(caption, language)]),
);
const radarLabels = Object.fromEntries(localizedRadarLabels);
const roots=new WeakMap();
const precisePointer=()=>typeof matchMedia==='function'&&matchMedia('(any-pointer: fine)').matches;
export function renderRadar(host,{series,metrics,height,label,margin={top:20,bottom:20,left:84,right:84}}){
 let root=roots.get(host);if(!root){root=createRoot(host);roots.set(host,root);}
 flushSync(()=>root.render(React.createElement(ThemeProvider,{theme:heroesTheme},React.createElement(RadarChart,{series,radar:{metrics,labelFormatter:name=>kingdomRadarLabel(name,radarLabels)},height:kingdomRadarHeight(height),hideLegend:true,...(precisePointer()?{}:{highlight:'none',slotProps:{tooltip:{trigger:'none'}}}),skipAnimation:true,divisions:3,shape:'sharp','aria-label':label,margin,sx:{color:heroesTheme.palette.text.primary,'& text':{fill:heroesTheme.palette.text.primary,fontFamily:heroesTheme.typography.fontFamily,fontSize:heroesTheme.typography.caption.fontSize},'& .MuiRadarGrid-radial':{stroke:'#8d744c'},'& .MuiRadarGrid-stripe':{fill:'transparent'}}}))));
}
export function disposeRadar(host){const root=roots.get(host);if(root){root.unmount();roots.delete(host);}}
