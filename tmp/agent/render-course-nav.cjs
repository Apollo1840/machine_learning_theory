const { readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const courses = require('./course-tree.cjs');

const htmlDirectory = join(__dirname, 'html');
const check = process.argv.includes('--check');
const courseAssets = [
  '  <link rel="stylesheet" href="guanjie.css?v=shared-course-nav">',
  '  <link rel="stylesheet" href="style.css?v=lantai-brand">',
  '  <script src="script.js?v=lantai-brand" defer></script>',
].join('\n');
const childrenOf = node => node.children ?? [];
const lessonIds = node => node.id ? [node.id] : childrenOf(node).flatMap(lessonIds);
const lessonTags = html => Array.from(html.matchAll(/<article\b[^>]*\bdata-lesson\b[^>]*>/g), ([tag]) => tag);

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function topicLink(node, currentId, currentValue, numbered = false) {
  const [id, ...descendants] = lessonIds(node);
  const current = id === currentId;
  const classes = numbered ? ` class="tree-link${current ? ' tree-active' : ''}"` : '';
  const group = descendants.length ? ` data-topic-group="${descendants.join(' ')}"` : '';
  const active = current ? ` aria-current="${currentValue}"` : '';
  const number = numbered ? `<span class="tree-index">${escapeHtml(node.number)}</span> ` : '';
  return `<a${classes} href="#${id}"${group}${active}>${number}${escapeHtml(node.label)}</a>`;
}

function renderHeader(course, firstId) {
  const sections = childrenOf(course);
  const topLinks = courses.map(node => {
    const current = node === course ? ' aria-current="page"' : '';
    return `      <a class="top-link" href="${node.page}"${current}>${escapeHtml(node.label)}</a>`;
  });
  const secondLevel = sections.length ? [
    '  <div class="shell">',
    '    <nav class="method-nav" aria-label="二级导航" data-topic-selector data-topic-current="page" data-topic-scroll="lesson">',
    ...sections.map(node => `      ${topicLink(node, firstId, 'page')}`),
    '    </nav>',
    '  </div>',
  ] : [];

  return [
    `<header class="masthead${sections.length ? '' : ' masthead--single-nav'}">`,
    '  <div class="shell topbar">',
    '    <a class="brand" href="index.html">',
    '      <img class="brand-icon" src="lantai-app-icon.png" alt="" width="32" height="32">',
    '      <span>兰台-AI智能体</span>',
    '    </a>',
    '    <nav class="course-nav" aria-label="课程大分区">',
    ...topLinks,
    '    </nav>',
    '  </div>',
    ...secondLevel,
    '</header>',
  ].join('\n');
}

function renderSidebar(sections, firstId) {
  if (!sections.length) return '';
  const active = sections.find(section => lessonIds(section)[0] === firstId);
  const trees = sections.flatMap(section => [
    `    <nav aria-label="${escapeHtml(section.label)}章节" data-topic-tree${section === active ? '' : ' hidden'}>`,
    `      <p class="sidebar-title">${escapeHtml(section.label)}</p>`,
    ...section.children.map(node => `      ${topicLink(node, firstId, 'location', true)}`),
    '    </nav>',
  ]);
  return [`  <aside class="sidebar" data-course-sidebar${active ? '' : ' hidden'}>`, ...trees, '  </aside>'].join('\n');
}

function renderTabs(node, firstId) {
  const children = childrenOf(node);
  if (!children.length) return [];
  return [
    `    <nav class="badges" aria-label="${escapeHtml(node.tabsLabel ?? `${node.label}专题`)}" data-topic-tabs${lessonIds(node)[0] === firstId ? '' : ' hidden'}>`,
    ...children.map(child => `      ${topicLink(child, firstId, 'true')}`),
    '    </nav>',
    ...children.flatMap(child => renderTabs(child, firstId)),
  ];
}

function renderMapNode(node, indent, page = node.page, parent) {
  const id = lessonIds(node)[0];
  const href = node.page ? page : `${page}#${id}`;
  const label = node.label === '综述' ? ` aria-label="${escapeHtml(`${parent.label}综述`)}"` : '';
  const active = node.page === 'index.html' ? ' aria-current="page"' : '';
  const link = `<a href="${href}"${label}${active}>${escapeHtml(node.label)}</a>`;
  const children = childrenOf(node);
  if (!children.length && !node.description) return [`${indent}<li>${link}</li>`];

  const description = node.description ? [`${indent}  <p>${escapeHtml(node.description)}</p>`] : [];
  const subtree = children.length ? [
    `${indent}  <ul role="list">`,
    ...children.flatMap(child => renderMapNode(child, `${indent}    `, page, node)),
    `${indent}  </ul>`,
  ] : [];
  return [`${indent}<li>`, `${indent}  ${link}`, ...description, ...subtree, `${indent}</li>`];
}

function renderMap() {
  return [
    '        <nav class="course-map" aria-labelledby="course-map-title">',
    '          <a class="course-map-root" href="./">兰台-AI智能体 /</a>',
    '          <ul class="course-map-branches" role="list">',
    ...courses.flatMap(node => renderMapNode(node, '            ')),
    '          </ul>',
    '        </nav>',
  ].join('\n');
}

function replaceRegion(html, name, content) {
  const region = new RegExp(`^( *)<!-- ${name} -->\\n[\\s\\S]*?^\\1<!-- /${name} -->$`, 'gm');
  if ([...html.matchAll(region)].length !== 1) throw new Error(`Expected one ${name} region.`);
  return html.replace(region, (_match, indent) => [
    `${indent}<!-- ${name} -->`,
    ...(content ? [content] : []),
    `${indent}<!-- /${name} -->`,
  ].join('\n'));
}

const coursePages = new Set(courses.map(course => course.page));
for (const file of readdirSync(htmlDirectory)) {
  if (file.endsWith('.html') && !coursePages.has(file) && lessonTags(readFileSync(join(htmlDirectory, file), 'utf8')).length) {
    throw new Error(`${file}: course articles must belong to a page registered in course-tree.cjs.`);
  }
}

for (const course of courses) {
  const path = join(htmlDirectory, course.page);
  const source = readFileSync(path, 'utf8');
  const ids = lessonIds(course);
  const actualIds = lessonTags(source).map(tag => tag.match(/\bid="([^"]+)"/)?.[1]);
  const expectedIds = ids.length ? ids : [undefined];
  if (expectedIds.length !== actualIds.length || new Set(actualIds).size !== actualIds.length ||
      expectedIds[0] !== actualIds[0] || expectedIds.some(id => !actualIds.includes(id))) {
    throw new Error(`${course.page}: course tree and article IDs differ.`);
  }

  const firstId = ids[0];
  const sections = childrenOf(course).filter(node => childrenOf(node).length);
  const tabs = sections.flatMap(node => node.children.flatMap(child => renderTabs(child, firstId)));
  let html = replaceRegion(source, 'course-assets', courseAssets);
  html = replaceRegion(html, 'course-header', renderHeader(course, firstId));
  html = replaceRegion(html, 'course-sidebar', renderSidebar(sections, firstId));
  html = replaceRegion(html, 'course-tabs', tabs.join('\n'));
  if (course.page === 'index.html') html = replaceRegion(html, 'course-map', renderMap());

  const hasSidebar = sections.some(section => lessonIds(section)[0] === firstId);
  html = html.replace(/<div class="shell workspace(?: workspace--no-sidebar)?">/, `<div class="shell workspace${hasSidebar ? '' : ' workspace--no-sidebar'}">`);
  if (check && html !== source) throw new Error(`${course.page}: run npm run render:course-nav.`);
  if (!check && html !== source) writeFileSync(path, html);
}

console.log(`${check ? 'Verified' : 'Rendered'} shared navigation for ${courses.length} course pages.`);
