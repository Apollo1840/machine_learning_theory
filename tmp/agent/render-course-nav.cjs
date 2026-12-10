const { createHash } = require('node:crypto');
const { readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const courses = require('./course-tree.cjs');

const htmlDirectory = join(__dirname, 'html');
const check = process.argv.includes('--check');
const siteName = '兰台-AI智能体';
const iconFile = 'lantai-app-icon.png';
const assetVersion = file => createHash('sha256').update(readFileSync(join(htmlDirectory, file))).digest('hex').slice(0, 12);
const iconUrl = `${iconFile}?v=${assetVersion(iconFile)}`;
const courseAssets = [
  `  <link rel="stylesheet" href="guanjie.css?v=${assetVersion('guanjie.css')}">`,
  '  <link rel="stylesheet" href="style.css?v=lantai-brand">',
  `  <script src="script.js?v=${assetVersion('script.js')}" defer></script>`,
].join('\n');
const childrenOf = node => node.children ?? [];
const lessonIds = node => node.id ? [node.id] : childrenOf(node).flatMap(lessonIds);
const lessonTags = html => Array.from(html.matchAll(/<article\b[^>]*\bdata-lesson\b[^>]*>/g), ([tag]) => tag);
const elementIds = html => Array.from(html.matchAll(/<[a-z][^>]*\sid="([^"]+)"[^>]*>/gi), ([, id]) => id);

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function renderSiteHead(html, file) {
  const title = /^(  <title>)([^\n]+)(<\/title>)$/m;
  if (!title.test(html)) throw new Error(`${file}: expected a page title in the document head.`);
  const branded = html.replace(title, (_match, open, text, close) => {
    const separator = text.lastIndexOf(' · ');
    const label = separator === -1 ? text : text.slice(0, separator);
    return `${open}${label} · ${escapeHtml(siteName)}${close}`;
  });
  return replaceRegion(branded, 'site-icon', `  <link rel="icon" type="image/png" sizes="128x128" href="${escapeHtml(iconUrl)}">`);
}

function topicLink(node, currentId, currentValue, numbered = false) {
  const [id, ...descendants] = lessonIds(node);
  const current = id === currentId;
  const classes = numbered ? ` class="tree-link${current ? ' tree-active' : ''}"` : '';
  const group = descendants.length ? ` data-topic-group="${descendants.join(' ')}"` : '';
  const active = current ? ` aria-current="${currentValue}"` : '';
  return `<a${classes} href="#${id}"${group}${active}>${numbered ? numberedLabel(node) : escapeHtml(node.label)}</a>`;
}

function numberedLabel(node) {
  const number = node.number ? `<span class="tree-index">${escapeHtml(node.number)}</span> ` : '';
  return `${number}${escapeHtml(node.label)}`;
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
    `      <img class="brand-icon" src="${escapeHtml(iconUrl)}" alt="" width="32" height="32">`,
    `      <span>${escapeHtml(siteName)}</span>`,
    '    </a>',
    '    <nav class="course-nav" aria-label="课程大分区">',
    ...topLinks,
    '    </nav>',
    '  </div>',
    ...secondLevel,
    '</header>',
  ].join('\n');
}

function renderSidebarNode(node, firstId, indent) {
  const children = childrenOf(node);
  if (!children.length) return [`${indent}${topicLink(node, firstId, 'location', true)}`];
  const active = lessonIds(node).includes(firstId);
  return [
    `${indent}<details class="tree" data-topic-branch${active ? ' open' : ''}>`,
    `${indent}  <summary${active ? ' class="tree-active"' : ''}>${numberedLabel(node)}</summary>`,
    `${indent}  <div class="tree-children">`,
    ...children.map(child => `${indent}    ${topicLink(child, firstId, 'location', true)}`),
    `${indent}  </div>`,
    `${indent}</details>`,
  ];
}

function renderSidebar(sections, firstId) {
  if (!sections.length) return '';
  const active = sections.find(section => lessonIds(section)[0] === firstId);
  const trees = sections.flatMap(section => [
    `    <nav aria-label="${escapeHtml(section.label)}章节" data-topic-tree${section === active ? '' : ' hidden'}>`,
    `      <p class="sidebar-title">${escapeHtml(section.label)}</p>`,
    ...section.children.flatMap(node => renderSidebarNode(node, firstId, '      ')),
    '    </nav>',
  ]);
  return [`  <aside class="sidebar" data-course-sidebar${active ? '' : ' hidden'}>`, ...trees, '  </aside>'].join('\n');
}

function renderTabs(node, firstId) {
  const children = childrenOf(node);
  if (!children.length) return [];
  if (children.some(child => childrenOf(child).length)) throw new Error(`${node.label}: the course tree supports up to five levels.`);
  return [
    `    <nav class="badges" aria-label="${escapeHtml(`${node.label}专题`)}" data-topic-tabs${lessonIds(node)[0] === firstId ? '' : ' hidden'}>`,
    ...children.map(child => `      ${topicLink(child, firstId, 'true')}`),
    '    </nav>',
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
    `          <a class="course-map-root" href="./">${escapeHtml(siteName)} /</a>`,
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

function verifyLessons(source, file, ids) {
  const articles = [...source.matchAll(/(<article\b[^>]*\bdata-lesson\b[^>]*>)([\s\S]*?)<\/article>/g)];
  const expected = ids.length ? ids : [undefined];
  const articleIds = articles.map(([, tag]) => elementIds(tag)[0]);
  if (articleIds.length !== expected.length || expected.some((id, index) => id !== articleIds[index])) {
    throw new Error(`${file}: the articles must appear in course tree order.`);
  }

  const pageIds = elementIds(source);
  if (new Set(pageIds).size !== pageIds.length) throw new Error(`${file}: duplicate element IDs.`);

  const toc = source.match(/<aside class="page-toc">([\s\S]*?)<\/aside>/)?.[1] ?? '';
  const outlines = [...toc.matchAll(/(<nav\b[^>]*>)([\s\S]*?)<\/nav>/g)];
  const seen = new Set();
  const anchorsByLesson = new Map(articles.map(([, tag, body]) => [elementIds(tag)[0], new Set(elementIds(body))]));
  for (const [, tag, links] of outlines) {
    const id = tag.match(/\bdata-topic-toc="([^"]+)"/)?.[1];
    const anchors = anchorsByLesson.get(id);
    if (!anchors || seen.has(id)) throw new Error(`${file}: invalid or duplicate page outline for ${id ?? 'the default article'}.`);
    seen.add(id);
    for (const [, href] of links.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)) {
      if (!href.startsWith('#') || !anchors.has(href.slice(1))) {
        throw new Error(`${file}: page outline link ${href} must point inside its own article.`);
      }
    }
  }
}

const coursePages = new Set(courses.map(course => course.page));
for (const file of readdirSync(htmlDirectory)) {
  if (!file.endsWith('.html') || coursePages.has(file)) continue;

  const path = join(htmlDirectory, file);
  const source = readFileSync(path, 'utf8');
  if (lessonTags(source).length) {
    throw new Error(`${file}: course articles must belong to a page registered in course-tree.cjs.`);
  }
  const html = renderSiteHead(source, file);
  if (check && html !== source) throw new Error(`${file}: run npm run render:course-nav.`);
  if (!check && html !== source) writeFileSync(path, html);
}

for (const course of courses) {
  const path = join(htmlDirectory, course.page);
  const source = readFileSync(path, 'utf8');
  const ids = lessonIds(course);
  verifyLessons(source, course.page, ids);

  const firstId = ids[0];
  const sections = childrenOf(course).filter(node => childrenOf(node).length);
  const fourthLevel = sections.flatMap(section => section.children.flatMap(childrenOf));
  const tabs = fourthLevel.flatMap(node => renderTabs(node, firstId));
  let html = renderSiteHead(source, course.page);
  html = replaceRegion(html, 'course-assets', courseAssets);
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
