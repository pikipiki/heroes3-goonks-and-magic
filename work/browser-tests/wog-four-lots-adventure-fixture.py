import importlib.util, io, json, zipfile, sys

with zipfile.ZipFile('maps/000-Goonk.vmap') as source:
 entries = {name: source.read(name) for name in source.namelist()}
header = json.loads(entries['header.json'])
header['name'] = '000 - WoG Classic Validation'
entries['header.json'] = json.dumps(header).encode()
terrain = json.loads(entries['surface_terrain.json'])
for row in terrain:
 row[21:23] = ['rc0_', 'rc0_']
entries['surface_terrain.json'] = json.dumps(terrain).encode()
objects = [obj for obj in json.loads(entries['objects.json'])
           if obj['instanceName'] in ['goonkTown', 'goonkHero', 'enemyTown']]
if sys.argv[1] == 'en':
 objects.append({'type': 'core:monster', 'subtype': 'core:peasant', 'instanceName': 'fleeingPeasants',
  'x': 19, 'y': 14, 'l': 0, 'template': {'animation': 'AVWpeas.def', 'mask': ['A'],
   'visitableFrom': ['+++', '+-+', '+++']}, 'options': {'amount': 20, 'character': 'savage', 'noGrowing': True}})
 objects.append({'type': 'core:monster', 'subtype': 'core:peasant', 'instanceName': 'karmicGuard',
  'x': 19, 'y': 17, 'l': 0, 'template': {'animation': 'AVWpeas.def', 'mask': ['A'],
   'visitableFrom': ['+++', '+-+', '+++']},
  'options': {'amount': 1, 'character': 'savage', 'noGrowing': True, 'neverFlees': True}})
hero = next(obj for obj in objects if obj['instanceName'] == 'goonkHero')
hero['options']['army'] = [{'type': 'core:archer', 'amount': 10}, {'type': 'core:marksman', 'amount': 10}]
hero['options']['type'] = 'core:edric'
hero['options']['experience'] = 3250
hero['options']['secondarySkills'] = {'core:scouting': 'expert', 'core:sorcery': 'expert'}
hero.update({'x': 11, 'y': 12})
objects.append({**hero, 'instanceName': 'bountyWitness', 'x': 29, 'y': 31,
 'options': {'owner': 'blue', 'type': 'core:christian',
 'army': [{'type': 'core:pikeman', 'amount': 10}]}})
objects.append({'type': 'core:learningStone', 'subtype': 'core:learningStone',
 'instanceName': 'remoteLearningStone', 'x': 13, 'y': 12, 'l': 0,
 'template': {'animation': 'AVSGZBO0.DEF', 'mask': ['A'],
              'visitableFrom': ['+++', '+-+', '+++']}, 'options': {}})
with open('mod/wake-of-gods/Mods/mithril/content/config/warehouse.json') as warehouse:
 definition = json.load(warehouse)['mithrilWarehouse']['types']['mithrilWarehouse']['templates']['avwrhsmt']
warehouse = 'wake-of-gods.mithril:mithrilWarehouse'
objects.append({'type': warehouse, 'subtype': warehouse, 'instanceName': 'remoteWarehouse',
 'x': 14, 'y': 11, 'l': 0, 'template': definition, 'options': {}})
objects.append({'type': 'wake-of-gods.mapobjects:resourceWarehouses',
 'subtype': 'wake-of-gods.mapobjects:woodWarehouse', 'instanceName': 'remoteWoodWarehouse',
 'x': 16, 'y': 11, 'l': 0,
 'template': {**definition, 'animation': 'warehouses/avwrhswd'}, 'options': {}})
objects.append({'type': 'wake-of-gods.mapdecorations:marketOfTimeoG',
 'subtype': 'wake-of-gods.mapdecorations:marketOfTimeWoG', 'instanceName': 'testMarket',
 'x': 10, 'y': 14, 'l': 0,
 'template': {'animation': 'AVXMKTT0', 'mask': ['VV', 'BA'],
              'visitableFrom': ['---', '--+', '+++']}, 'options': {}})
wizardry = sys.argv[1] == 'fr' or sys.argv[2] == 'wizardry-scroll'
if sys.argv[1] == 'fr':
 distant_hero = next(obj for obj in objects if obj['instanceName'] == 'bountyWitness')
 distant_hero.update({'x': 33, 'y': 32})
 for row in terrain:
  row[31:33] = ['rc0_', 'rc0_']
 entries['surface_terrain.json'] = json.dumps(terrain).encode()
 enemy_town = next(obj for obj in objects if obj['instanceName'] == 'enemyTown')
 enemy_town['options']['buildings'] = {
  'allOf': ['core:villageHall'],
  'noneOf': ['core:tavern'],
 }
 hero['options'].setdefault('artifacts', {})['mach2'] = 'core:ammoCart'
 hero['options']['army'] = [{'type': 'core:archer', 'amount': 30}, {'type': 'core:marksman', 'amount': 30}]
 header = json.loads(entries['header.json'])
 header['players']['tan'] = {'canPlay': 'AIOnly', 'allowedFactions': {'anyOf': ['core:castle']}, 'mainHero': 'warMachineWitness'}
 entries['header.json'] = json.dumps(header).encode()
 objects.append({**hero, 'instanceName': 'warMachineWitness', 'x': 17, 'y': 15,
  'options': {'owner': 'tan', 'type': 'core:orrin', 'army': [{'type': 'core:pikeman', 'amount': 12} for slot in range(7)],
   'artifacts': {'mach2': 'core:ammoCart', 'mach3': 'core:firstAidTent'}}})
 objects.append({'type': 'core:mine', 'subtype': 'core:gemPond', 'instanceName': 'ownedGemMine',
  'x': 17, 'y': 12, 'l': 0, 'template': {'animation': 'AVWpeas.def', 'mask': ['A'],
   'visitableFrom': ['+++', '+-+', '+++']}, 'options': {'owner': 'red'}})
 objects.append({'type': 'core:abandonedMine', 'subtype': 'core:mine', 'instanceName': 'abandonedMine',
  'x': 17, 'y': 10, 'l': 0, 'template': {'animation': 'AVWpeas.def', 'mask': ['A'],
   'visitableFrom': ['+++', '+-+', '+++']}, 'options': {'possibleResources': ['core:gold']}})
site = 'ztower1' if wizardry else 'zobj026'
catalog = 'mod/wake-of-gods/Mods/mapDecorations/content/config/mapDecorations/buildingsWoG.json'
with open(catalog) as buildings:
 text = ''.join(line for line in buildings if not line.lstrip().startswith('//'))
 definition = json.loads(text)[site]['types'][site]['templates'][site]
identity = 'wake-of-gods.mapdecorations:' + site
objects.append({'type': identity, 'subtype': identity, 'instanceName': 'trainingSite',
 'x': 15 if wizardry else 16, 'y': 14, 'l': 0, 'template': definition, 'options': {}})
if sys.argv[2] == 'team-ai':
 header = json.loads(entries['header.json'])
 header['name'] = '000 - WoG Team AI'
 header['players']['blue'].pop('mainTown')
 header['players']['blue']['mainHero'] = 'bountyWitness'
 header['players']['tan'] = {'canPlay': 'AIOnly', 'allowedFactions': {'anyOf': ['core:castle']},
                             'mainHero': 'alliedWitness'}
 header['teams'] = [['red'], ['blue', 'tan']]
 entries['header.json'] = json.dumps(header).encode()
 town = next(obj for obj in objects if obj['instanceName'] == 'goonkTown')
 pupil = next(obj for obj in objects if obj['instanceName'] == 'bountyWitness')
 pupil.update({'x': 26, 'y': 28})
 pupil['options']['experience'] = 900
 pupil['options']['secondarySkills'] = {'core:learning': 'basic'}
 objects = [town, hero, pupil,
  {**town, 'instanceName': 'westernTavern', 'x': 10, 'y': 22},
  {**town, 'instanceName': 'easternTavern', 'x': 19, 'y': 22},
  {**pupil, 'instanceName': 'alliedWitness', 'x': 31, 'y': 28,
   'options': {**pupil['options'], 'type': 'core:orrin', 'owner': 'tan',
               'experience': 1, 'secondarySkills': {}}}]
 for row in terrain:
  row[28:30] = ['rc0_', 'rc0_']
 entries['surface_terrain.json'] = json.dumps(terrain).encode()
elif sys.argv[2] == 'espionage':
 header = json.loads(entries['header.json'])
 header['name'] = '000 - WoG Espionage'
 header['players']['blue']['mainTown'].update({'x': 17, 'y': 12})
 entries['header.json'] = json.dumps(header).encode()
 hero['options']['experience'] = 1
 target = next(obj for obj in objects if obj['instanceName'] == 'enemyTown')
 target.update({'x': 17, 'y': 12})
 target['options']['name'] = 'Watchkeep'
 for translation in ('english.json', 'french.json'):
  labels = json.loads(entries[translation])
  labels['Watchkeep'] = 'Watchkeep'
  entries[translation] = json.dumps(labels).encode()
 target['options']['hasFort'] = False
 target['options']['buildings'] = {'allOf': ['core:villageHall', 'core:tavern', 'core:blacksmith',
  'core:marketplace', 'core:mageGuild1', 'core:dwellingLvl1']}
 objects = [obj for obj in objects if obj['instanceName'] in ['goonkTown', 'goonkHero', 'enemyTown', 'remoteLearningStone']]
 for row in terrain:
  row[14] = 'rc0_'
 entries['surface_terrain.json'] = json.dumps(terrain).encode()
elif sys.argv[2] == 'loot-artifacts':
 header = json.loads(entries['header.json'])
 header['name'] = '000 - WoG Monster Artifacts'
 header['allowedArtifacts'] = {'anyOf': ['core:centaurAxe', 'core:bootsOfSpeed']}
 entries['header.json'] = json.dumps(header).encode()
 hero['options']['army'] = [{'type': 'core:marksman', 'amount': 300}]
 objects = [obj for obj in objects if obj['instanceName'] in ['goonkTown', 'goonkHero', 'enemyTown']]
 for index in range(16):
  targetX, targetY = 6 + 4 * (index % 4), 14 + 4 * (index // 4)
  objects.append({'type': 'core:monster', 'subtype': 'core:pikeman', 'instanceName': f'artifactGuard{index}',
   'x': targetX, 'y': targetY, 'l': 0, 'template': {'animation': 'AVWpikX0.def', 'mask': ['A'],
    'visitableFrom': ['+++', '+-+', '+++']}, 'options': {'amount': 25, 'character': 'savage', 'noGrowing': True}})
elif sys.argv[2] == 'wizardry-scroll':
 header = json.loads(entries['header.json'])
 header['name'] = '000 - WoG Wizardry'
 entries['header.json'] = json.dumps(header).encode()
 hero['options']['secondarySkills'] = {'core:wisdom': 'expert'}
 school = next(obj for obj in objects if obj['instanceName'] == 'trainingSite')
 objects = [obj for obj in objects if obj['instanceName'] in ['goonkTown', 'goonkHero', 'enemyTown', 'trainingSite']]
 objects.append({**school, 'instanceName': 'secondSchool', 'x': 17, 'y': 14})
 objects.append({'type': 'core:spellScroll', 'subtype': 'core:object', 'instanceName': 'hasteScroll',
  'x': 12, 'y': 13, 'l': 0, 'template': {'animation': 'AVA0001.def', 'mask': ['VA'],
  'visitableFrom': ['+++', '+-+', '+++']}, 'options': {'spell': 'core:haste'}})
elif sys.argv[2] == 'bounty-combat':
 header = json.loads(entries['header.json'])
 header['name'] = '000 - WoG Bounty Rewards'
 entries['header.json'] = json.dumps(header).encode()
 terrain = [['rc0_'] * 36 for row in range(36)]
 for row in range(6, 19):
  terrain[row][4:19] = ['gr0_'] * 15
 terrain[29][25:30] = ['gr0_'] * 5
 entries['surface_terrain.json'] = json.dumps(terrain).encode()
 hero['options']['army'] = [{'type': 'core:azureDragon', 'amount': 40}]
 hero['options']['secondarySkills'] = {'core:logistics': 'expert', 'core:scouting': 'expert'}
 objects = [obj for obj in objects if obj['instanceName'] in ['goonkTown', 'goonkHero', 'enemyTown']]
entries['objects.json'] = json.dumps(objects).encode()
spec = importlib.util.spec_from_file_location('normalizer', 'scripts/normalize-map-instances.py')
normalizer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(normalizer)
output = io.BytesIO()
with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as archive:
 for name, data in normalizer.normalize(entries).items():
  archive.writestr(name, data)
sys.stdout.buffer.write(output.getvalue())
