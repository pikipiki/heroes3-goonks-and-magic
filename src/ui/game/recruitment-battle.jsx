import { battleResultHasScore } from '../../browser/battle-result-stats-label.mts'
import { battleActionDisabled } from '../../browser/battle-action-disabled.mts'
import { skillTreeSubtitle } from '../../browser/skill-tree-subtitle.mts'
import { heroHireInspectionDisabled } from '../../browser/hero-hire-inspection-tab.mts'
import { heroHireDisabled } from '../../browser/hero-hire-disabled.mts'
import { recruitmentCreatureDisabled } from '../../browser/recruitment-creature-disabled.mts'
import { creatureAbilityKey } from '../../browser/creature-ability-key.mts'
import { evolutionCardDisabled } from '../../browser/evolution-card-disabled.mts'
import { buildingConstructionDisabled } from '../../browser/building-construction-disabled.mts'
import { buildingPrerequisiteVariant } from '../../browser/building-prerequisite-variant.mts'
import { buildingPrerequisitesVisible } from '../../browser/building-prerequisites-visible.mts'
import { battleInitiativeChip } from '../../browser/battle-initiative-chip.mts'
import { upgradeConfirmationDisabled } from '../../browser/upgrade-confirmation-disabled.mts'
import { buildingPrerequisiteKey } from '../../browser/building-prerequisite-key.mts'
import { recruitmentRosterColumns } from '../../browser/recruitment-roster-columns.mts'
import { evolutionDisplayTier } from '../../browser/evolution-display-tier.mts'
import { skillTreeChildren } from '../../browser/skill-tree-children.mts'
import { filterSpellPickerEntries } from '../../browser/spell-picker-filter.mts'
import { FittedText } from "../fitted-text.jsx";
import React, { useState } from "react";
import { Box, Stack, Typography, Chip, Tabs, Tab, List, ListItem, ListItemText, TextField, Alert } from "../components.mjs";
import { HeroesPanel, HeroesButton, EvolutionCard, StatGrid, ChoiceTile, ConfirmDialog, ActionDock } from "../heroes-kit.mjs";
import { HeroIdentityCard } from "./setup-hero.jsx";
import { useGameText, Picture, Cost, Empty, Action, Heading } from "./shared.jsx";
export function CreatureDetails({ creature, art, stats = [], abilities = [], count }) {
  const t = useGameText();
  return <Stack data-game-component="details" sx={{ gap: 2 }}><Box className="gx-creature-details"><Box className="gx-creature-art">{art || <Picture src={creature.image} alt={creature.name} size="100%" />}</Box><Stack sx={{ gap: 1 }}><Heading>{creature.name}</Heading><StatGrid stats={stats} />{count != null && <Typography variant="body2">{t("Cr\xE9atures dans la troupe", "Creatures in stack")} : {count}</Typography>}</Stack></Box>{creature.description && <Typography>{creature.description}</Typography>}{abilities.length > 0 && <Stack sx={{ gap: 1 }}><Heading>{t("Capacit\xE9s sp\xE9ciales", "Special abilities")}</Heading><List disablePadding>{abilities.map((ability, index) => <ListItem key={creatureAbilityKey(ability.id, index)} disableGutters><ListItemText primary={ability.name} secondary={ability.description} slotProps={{ secondary: { sx: { whiteSpace: "normal" } } }} /></ListItem>)}</List></Stack>}</Stack>;
}
export function EvolutionPicker({ evolutions, selected, onSelect, label }) {
  const t = useGameText();
  return <Box role="group" aria-label={label || t("\xC9volutions", "Evolutions")} className="gx-evolution-grid" data-game-component="evolution-grid">{!evolutions.length && <Empty />}{evolutions.map((evolution, index) => <EvolutionCard key={evolution.id} name={evolution.name} tier={evolutionDisplayTier(evolution.tier, index)} selected={selected === evolution.id} disabled={evolutionCardDisabled(Boolean(onSelect), evolution.disabled)} onClick={() => onSelect(evolution.id)}>{evolution.art || <Picture src={evolution.image} alt="" size={56} />}</EvolutionCard>)}</Box>;
}
export function RecruitmentRoster({ families, selected, onSelect, iconURL, labels, height = 400 }) {
  const t = useGameText();
  return <Box className="gx-roster" sx={{ height }} data-game-component="roster">{families.length ? families.map((family) => <HeroesPanel key={family.id}><Stack sx={{ gap: 1, height: "100%", minHeight: 0 }}><Stack direction="row" sx={{ gap: 1, justifyContent: "space-between" }}><Typography component="h3" variant="body2" sx={{ fontWeight: 600 }}>{family.name}</Typography><Typography variant="caption">{family.stock} {t("disponibles", "available")}</Typography></Stack><Box className="gx-roster-forms" style={{ "--gx-forms": recruitmentRosterColumns(family.creatures.length) }}>{family.creatures.map((creature) => <ChoiceTile key={creature.id} name={<FittedText maxFont={11}>{creature.name}</FittedText>} selected={selected === creature.id} disabled={recruitmentCreatureDisabled(Boolean(onSelect), creature.disabled)} onClick={() => onSelect(creature.id)} subtitle={!creature.available ? t("Verrouill\xE9", "Locked") : void 0}><Stack sx={{ gap: 1, alignItems: "center" }}><Box className="gx-roster-art">{creature.art || <Picture src={creature.image} size="100%" />}</Box><Cost cost={creature.cost} iconURL={iconURL} labels={labels} /></Stack></ChoiceTile>)}</Box></Stack></HeroesPanel>) : <Empty />}</Box>;
}
export function BuildingProject({ building, iconURL, labels, onBuild, onSelect, selected = false }) {
  const t = useGameText();
  return <HeroesPanel data-game-component="building"><Stack sx={{ gap: 1.5 }}><ChoiceTile name={building.name} subtitle={building.subtitle} selected={selected} disabled={!onSelect} onClick={() => onSelect?.(building.id)}><Picture src={building.image} size={80} /></ChoiceTile><Typography>{building.description}</Typography><Cost cost={building.cost} iconURL={iconURL} labels={labels} />{buildingPrerequisitesVisible(building.prerequisites?.length) && <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>{building.prerequisites.map((item) => <Chip key={buildingPrerequisiteKey(item.id, item.name)} label={item.name} variant={buildingPrerequisiteVariant(item.met)} />)}</Stack>}{building.reason && <Alert severity="warning">{building.reason}</Alert>}<Action primary onClick={() => onBuild?.(building.id)} disabled={buildingConstructionDisabled(Boolean(onBuild), building.canBuild)}>{t("Construire", "Build")}</Action></Stack></HeroesPanel>;
}
export function HeroHireCard({ hero, cost, iconURL, labels, previews = {}, onInspect, onRecruit, canRecruit = true, reason }) {
  const t = useGameText(), [tab, setTab] = useState("skills"), [confirm, setConfirm] = useState(false);
  const tabs = [["skills", t("Comp\xE9tences", "Skills")], ["equipment", t("\xC9quipement", "Equipment")], ["spells", t("Grimoire", "Spellbook")]];
  return <Stack data-game-component="hire" sx={{ gap: 2 }}><HeroIdentityCard hero={hero} /><Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" aria-label={t("Fiche du h\xE9ros \xE0 recruter", "Hero hiring preview")}>{tabs.map(([value, label]) => <Tab key={value} value={value} label={label} />)}</Tabs><Box role="region" aria-label={tabs.find(([id]) => id === tab)[1]}>{previews[tab] || <Empty />}</Box><Cost cost={cost} iconURL={iconURL} labels={labels} />{reason && <Alert severity="warning">{reason}</Alert>}<Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}><Action onClick={() => onInspect?.("skills")} disabled={heroHireInspectionDisabled(Boolean(onInspect))}>{t("Fiche du h\xE9ros", "Hero details")}</Action><Action primary onClick={() => setConfirm(true)} disabled={heroHireDisabled(Boolean(onRecruit), canRecruit)}>{t("Recruter", "Recruit")}</Action></Stack><ConfirmDialog open={confirm} title={t("Recruter ce h\xE9ros ?", "Recruit this hero?")} onClose={() => setConfirm(false)} onConfirm={() => {
    setConfirm(false);
    onRecruit?.(hero.id);
  }} cancelLabel={t("Retour", "Back")} confirmLabel={t("Recruter", "Recruit")}><Typography>{hero.name}</Typography><Cost cost={cost} iconURL={iconURL} labels={labels} /></ConfirmDialog></Stack>;
}
export function SpellPicker({ spells, schools, school, onSchool, selected, onSelect, onChoose, oneClick = false, readOnly = false, lastSpell, onReuse }) {
  const t = useGameText(), [query, setQuery] = useState("");
  const filtered = filterSpellPickerEntries(spells, school, query), chosen = filtered.find((spell) => spell.id === selected);
  return <Stack data-game-component="spells" sx={{ gap: 1.5 }}>{!readOnly && <Action onClick={() => onReuse?.(lastSpell)} disabled={!onReuse || !lastSpell || lastSpell.enabled === false}>{t("R\xE9utiliser le dernier sort", "Reuse last spell")}</Action>}<Tabs value={school || "all"} onChange={(_, value) => onSchool?.(value)} variant="scrollable" aria-label={t("\xC9cole de magie", "Magic school")}>{schools.map((item) => <Tab key={item.id} value={item.id} label={item.name} disabled={!onSchool} />)}</Tabs><TextField label={t("Rechercher un sort", "Search spells")} value={query} onChange={(e) => setQuery(e.target.value)} /><Box className="gx-spell-grid">{filtered.length ? filtered.map((spell) => <ChoiceTile key={spell.id} name={spell.name} subtitle={spell.mana + " " + t("mana", "mana")} selected={spell.id === selected} disabled={!onSelect} onClick={() => {
    onSelect?.(spell.id);
    if (!readOnly && oneClick && spell.enabled && onChoose) onChoose(spell);
  }}><Picture src={spell.image} />{!spell.enabled && <Chip size="small" label={t("Indisponible", "Unavailable")} />}</ChoiceTile>) : <Empty />}</Box>{chosen && <HeroesPanel><Stack sx={{ gap: 1 }}><Heading>{chosen.name}</Heading><Typography>{chosen.description}</Typography><Typography variant="body2">{chosen.targetLabel}</Typography>{chosen.reason && <Alert severity="warning">{chosen.reason}</Alert>}</Stack></HeroesPanel>}{!readOnly && <Action primary onClick={() => onChoose?.(chosen)} disabled={!onChoose || !chosen?.enabled}>{t("Choisir la cible", "Choose target")}{chosen && " \xB7 " + chosen.mana + " " + t("mana", "mana")}</Action>}</Stack>;
}
export function SkillTree({ nodes, selected, onSelect, label }) {
  const t = useGameText(), ids = new Set(nodes.map((node) => node.id));
  const branch = (parent, ancestors) => skillTreeChildren(nodes, parent, ids, ancestors).map((node) => <ListItem key={node.id} disableGutters sx={{ display: "block" }}><ChoiceTile name={node.name} subtitle={skillTreeSubtitle(node.reason, node.description)} selected={node.id === selected} disabled={!onSelect || node.disabled} onClick={() => onSelect(node.id)}><Picture src={node.image} /><Chip label={node.level} size="small" /></ChoiceTile>{node.prerequisites?.length > 0 && <Typography variant="caption">{t("Pr\xE9requis", "Prerequisites")} : {node.prerequisites.join(", ")}</Typography>}<List disablePadding sx={{ pl: 2, borderLeft: "1px solid #a5884b" }}>{branch(node.id, /* @__PURE__ */ new Set([...ancestors, node.id]))}</List></ListItem>);
  const roots = branch(null, /* @__PURE__ */ new Set());
  return <Box role="group" aria-label={label || t("Comp\xE9tences", "Skills")} data-game-component="skills">{roots.length ? <List disablePadding>{roots}</List> : <Empty />}</Box>;
}
export function UpgradeQuote({ rows, totalCost, iconURL, labels, onConfirm, canUpgrade, reason }) {
  const t = useGameText(), [confirm, setConfirm] = useState(false);
  return <Stack data-game-component="upgrade" sx={{ gap: 1.5 }}>{rows.length ? rows.map((row) => <HeroesPanel key={row.id}><Stack sx={{ gap: 1 }}><Typography>{row.count} × {row.from} → {row.to}</Typography><Cost cost={row.cost} iconURL={iconURL} labels={labels} />{row.reason && <Typography variant="body2">{row.reason}</Typography>}</Stack></HeroesPanel>) : <Empty />}{reason && <Alert severity="warning">{reason}</Alert>}<Stack direction="row" sx={{ gap: 1, justifyContent: "space-between" }}><Typography>{t("Total", "Total")}</Typography><Cost cost={totalCost} iconURL={iconURL} labels={labels} /></Stack><Action primary onClick={() => setConfirm(true)} disabled={upgradeConfirmationDisabled(Boolean(onConfirm), Boolean(canUpgrade), rows.length)}>{t("Tout am\xE9liorer", "Upgrade all")}</Action><ConfirmDialog open={confirm} title={t("Confirmer les am\xE9liorations", "Confirm upgrades")} onClose={() => setConfirm(false)} onConfirm={() => {
    setConfirm(false);
    onConfirm?.();
  }} cancelLabel={t("Retour", "Back")} confirmLabel={t("Confirmer", "Confirm")}><Cost cost={totalCost} iconURL={iconURL} labels={labels} /></ConfirmDialog></Stack>;
}
export function BattleHUD({ active, stats = [], effects = [], initiative = [], actions, onAction, onInspect }) {
  const t = useGameText();
  return <Stack data-game-component="battle-hud" sx={{ gap: 1.5 }}><ChoiceTile name={active.name} subtitle={active.count + " \xB7 " + active.health} disabled={!onInspect} onClick={onInspect}><Picture src={active.image} size={48} /></ChoiceTile><StatGrid stats={stats} /><Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>{effects.map((effect) => <Chip key={effect.id} label={effect.name} />)}</Stack><Stack direction="row" className="gx-initiative" role="group" aria-label={t("Ordre des cr\xE9atures", "Creature order")} sx={{ gap: 1 }}>{initiative.map((unit) => <Chip key={unit.id} label={unit.name} variant={battleInitiativeChip(Boolean(unit.active))} />)}</Stack><ActionDock>{actions.map((action) => <Action key={action.id} onClick={() => onAction?.(action.id)} disabled={battleActionDisabled(Boolean(onAction), action.enabled)} primary={action.primary}>{action.label}</Action>)}</ActionDock></Stack>;
}
export function BattleResult({ won, description, experience, sides, score, onConfirm }) {
  const t = useGameText();
  return <Stack data-game-component="result" sx={{ gap: 2 }}><Heading>{won ? t("Victoire", "Victory") : t("D\xE9faite", "Defeat")}</Heading><Typography>{description}</Typography>{experience != null && <Typography>{experience} XP</Typography>}{battleResultHasScore(score) && <Typography>{t("Score", "Score")} : {score}</Typography>}<Box className="gx-two-panes">{sides.map((side) => <HeroesPanel key={side.id}><Stack sx={{ gap: 1 }}><Stack direction="row" sx={{ gap: 1, alignItems: "center" }}><Picture src={side.portrait} /><Heading>{side.name}</Heading></Stack><Typography variant="body2">{side.winner ? t("Victorieux", "Victorious") : t("Vaincu", "Defeated")}</Typography><Heading>{t("Pertes", "Losses")}</Heading>{side.losses.length ? <List disablePadding>{side.losses.map((loss) => <ListItem key={loss.id} disableGutters sx={{ gap: 1 }}><Box sx={{ width: 48, height: 48, flexShrink: 0 }}>{loss.art || <Picture src={loss.image} />}</Box><ListItemText primary={loss.name} /><Typography component="span">−{loss.count}</Typography></ListItem>)}</List> : <Typography>{t("Aucune perte", "No casualties")}</Typography>}</Stack></HeroesPanel>)}</Box><Action primary onClick={onConfirm}>{t("Confirmer", "Confirm")}</Action></Stack>;
}
