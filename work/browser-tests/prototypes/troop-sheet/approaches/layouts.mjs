import {
  actionDockMarkup,
  buttonMarkup,
  screenHeaderMarkup,
  statGridMarkup,
} from '/web/ui/material-components.mjs'
import { verticalTabsMarkup } from '/web/ui/vertical-tabs.mjs'
import { copy, descriptionMarkup, text } from '../troop-sheet-copy.mjs'
import {
  currentRank,
  experience,
  formatExperience,
  maxRank,
  milestones,
  nextThreshold,
  stats,
  thresholds,
} from '../troop-sheet-data.mjs'

export const approaches = {
  portrait: text('Portrait', 'Portrait'),
  compare: text('Comparateur', 'Compare'),
  codex: 'Codex',
}
export const chapters = {
  profile: text('Profil', 'Profile'),
  path: text('Progression', 'Progression'),
  story: text('Histoire', 'Story'),
}
export const storyAction = text('Lire la description', 'Read the description')

export function tabsMarkup(items, selected, group, controls, label) {
  return `<nav class="troop-approach__tabs" data-ui-tabs aria-label="${label}">
    ${Object.entries(items)
      .map(
        ([
          key,
          title,
        ]) => `<button type="button" id="lab-${group}-${key}" aria-controls="${controls}"
        aria-pressed="${key === selected}" data-${group}="${key}">${title}</button>`,
      )
      .join('')}
  </nav>`
}

function artMarkup() {
  return `<figure class="troop-approach__art">
    <img src="/portrait.png" alt="${copy.artwork}">
  </figure>`
}

function factsMarkup() {
  return `<section class="troop-approach__facts" aria-labelledby="lab-stats">
    <h3 id="lab-stats">${copy.currentStats}</h3>
    ${statGridMarkup(stats, { label: copy.currentStats })}
  </section>`
}

function progressMarkup() {
  return `<section class="troop-approach__xp" aria-labelledby="lab-xp">
    <div class="troop-approach__line">
      <h3 id="lab-xp">${copy.experience}</h3>
      <span class="troop-approach__rank-label">${copy.rank} ${currentRank} / ${maxRank}</span>
    </div>
    <div class="troop-approach__line">
      <span id="lab-xp-target">${copy.untilRank} ${currentRank + 1}</span>
      <strong>${formatExperience(nextThreshold - experience)} ${copy.remaining}</strong>
    </div>
    <progress value="${experience - thresholds[currentRank]}" max="${nextThreshold - thresholds[currentRank]}"
      aria-labelledby="lab-xp-target"
      aria-valuetext="${formatExperience(experience)} / ${formatExperience(nextThreshold)} ${copy.perCreature}"></progress>
  </section>`
}

function radarMarkup() {
  return `<figure class="troop-approach__forces">
    <figcaption>${copy.strengths}</figcaption>
    <div class="troop-approach__radar" data-radar-host></div>
    <p class="troop-approach__legend">
      <span>${copy.rank} ${currentRank} ${copy.current}</span>
      <span data-preview-legend></span>
    </p>
  </figure>`
}

function sliderMarkup(rank) {
  return `<section class="troop-approach__slider" aria-labelledby="lab-slider-label">
    <label id="lab-slider-label" for="lab-rank">${copy.slider}</label>
    <input id="lab-rank" type="range" min="0" max="${maxRank}" step="1" value="${rank}"
      aria-labelledby="lab-slider-label">
    <div class="troop-approach__line" aria-hidden="true">
      <span>${copy.rank} 0</span><span>${copy.rank} ${maxRank}</span>
    </div>
    <div class="troop-approach__result" aria-live="polite" aria-atomic="true">
      <h4 data-rank-title></h4>
      <p data-rank-detail></p>
      <p data-rank-gains></p>
    </div>
  </section>`
}

function disclosureMarkup(label, content, attributes = '') {
  return `<details data-ui-accordion class="troop-approach__disclosure" ${attributes}>
    <summary>${label}</summary>${content}
  </details>`
}

function portraitMarkup(rank) {
  return `<div class="troop-approach__portrait">
    ${artMarkup()}
    <div class="troop-approach__reading">
      ${factsMarkup()}
      ${progressMarkup()}
      ${disclosureMarkup(copy.slider, `<div class="troop-approach__duet">${radarMarkup()}${sliderMarkup(rank)}</div>`, 'data-portrait-ranks')}
      ${disclosureMarkup(text('Description et capacités', 'Description and abilities'), descriptionMarkup())}
    </div>
  </div>`
}

export function compareMarkup(rank, storyOpen) {
  if (storyOpen) {
    return `<div class="troop-approach__story">
      ${descriptionMarkup()}
      ${actionDockMarkup(buttonMarkup({ label: text('Revenir au comparateur', 'Back to comparison'), attributes: 'data-compare-mode="ranks"' }))}
    </div>`
  }
  return `<div class="troop-approach__compare">
    ${progressMarkup()}
    <div class="troop-approach__duet">${radarMarkup()}${sliderMarkup(rank)}</div>
    ${factsMarkup()}
    ${actionDockMarkup(buttonMarkup({ label: storyAction, attributes: 'data-compare-mode="story"' }))}
  </div>`
}

function milestonesMarkup(rank) {
  return `<section class="troop-approach__milestones" aria-labelledby="lab-milestones">
    <h3 id="lab-milestones">${text('Paliers et pouvoirs', 'Milestones and abilities')}</h3>
    <ol>${milestones
      .map(({ rank: milestone, stat, amount, power }) => {
        const benefit =
          power ?? `${stats.find(({ key }) => key === stat).name} +${amount}`
        return `<li>${buttonMarkup({
          label: `${copy.rank} ${milestone} · ${benefit}`,
          variant: 'text',
          attributes: `data-milestone="${milestone}" aria-pressed="${milestone === rank}"`,
        })}</li>`
      })
      .join('')}</ol>
  </section>`
}

export function chapterMarkup(chapter, rank) {
  if (chapter === 'story') return descriptionMarkup()
  if (chapter === 'profile')
    return `<div class="troop-approach__profile">${artMarkup()}${factsMarkup()}</div>`
  return `<div class="troop-approach__journey">
    ${progressMarkup()}
    ${milestonesMarkup(rank)}
    <div class="troop-approach__duet">${sliderMarkup(rank)}${radarMarkup()}</div>
  </div>`
}

function codexMarkup(chapter) {
  return `<div class="troop-approach__codex">
    ${verticalTabsMarkup({
      className: 'troop-approach__tabs troop-approach__chapters',
      label: text('Chapitres du codex', 'Codex chapters'),
      landscapeOnly: true,
      items: Object.entries(chapters).map(([key, label]) => ({
        label,
        selected: key === chapter,
        attributes: `id="lab-chapter-${key}" aria-controls="lab-chapter" data-chapter="${key}"`,
      })),
    })}
    <div id="lab-chapter" class="troop-approach__chapter" role="tabpanel" tabindex="0"></div>
  </div>`
}

export function shellMarkup(variant, rank, chapter) {
  const layouts = {
    portrait: () => portraitMarkup(rank),
    compare: () => `<div class="troop-approach__studio">
      ${artMarkup()}<div data-compare-panel class="troop-approach__studio-panel" tabindex="0"></div>
    </div>`,
    codex: () => codexMarkup(chapter),
  }
  return `<article class="troop-approach troop-approach--${variant}" aria-labelledby="lab-title">
    ${screenHeaderMarkup({
      title: copy.title,
      titleId: 'lab-title',
      subtitle: copy.subtitle,
      closeAttributes: 'data-lab-close',
    })}
    <div class="troop-approach__workspace" data-workspace tabindex="0">
      ${layouts[variant]()}
    </div>
  </article>`
}
