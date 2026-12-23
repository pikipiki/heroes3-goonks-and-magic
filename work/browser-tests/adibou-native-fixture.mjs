import { execFileSync } from 'node:child_process'

export const adibouMapName = '000 - Adibou animation test'

export const adibouMap = execFileSync('python3', [
  '-c',
  `import io,json,sys,zipfile
out=io.BytesIO()
with zipfile.ZipFile('maps/000-Goonk.vmap') as src,zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as dst:
 for name in src.namelist():
  data=src.read(name)
  if name=='header.json':
   header=json.loads(data);header['name']='000 - Adibou animation test';data=json.dumps(header).encode()
  if name=='objects.json':
   objects=json.loads(data)
   town=next(o for o in objects if o.get('instanceName')=='goonkTown')
   town['options']['buildings']={'allOf':['goonk:'+k for k in ['villageHall','fort','tavern','dwellingLvl6','dwellingLvl8','dwellingUpLvl8']]}
   town['options']['army']=[{'type':'goonk:planeswalker','amount':2},{'type':'goonk:elementalist','amount':2}]
   hero=next(o for o in objects if o.get('instanceName')=='goonkHero')
   hero['options']['army']=[{'type':'goonk:planeswalker','amount':1},{'type':'goonk:elementalist','amount':1}]
   hero['options']['secondarySkills']={}
   hero['options']['primarySkills']={'attack':0,'defence':0,'spellpower':0,'knowledge':1}
   guard=next(o for o in objects if o.get('instanceName')=='trainingGuard')
   guard.update({'subtype':'core:pikeman','x':10,'y':11})
   guard['options']['amount']=210
   data=json.dumps(objects).encode()
  dst.writestr(name,data)
sys.stdout.buffer.write(out.getvalue())`,
])
