const { mkdirSync, readFileSync, readdirSync, writeFileSync } = require('node:fs');
const { dirname, join } = require('node:path');
const katex = require('katex');

const htmlDirectory = join(__dirname, 'html');
const content = join(htmlDirectory, 'content');
const vendor = join(htmlDirectory, 'assets', 'vendor', 'katex');
const packageDirectory = dirname(dirname(require.resolve('katex')));
const dist = join(packageDirectory, 'dist');
const check = process.argv.includes('--check');

const colorClasses = new Set(['pg-score', 'pg-weight']);
const options = {
  output: 'htmlAndMathml',
  throwOnError: true,
  strict: code => code === 'htmlExtension' || code === 'unicodeTextInMathMode' ? 'ignore' : 'error',
  trust: context => context.command === '\\htmlClass' && colorClasses.has(context.class),
  macros: {
    '\\pgScore': '\\htmlClass{pg-score}{#1}',
    '\\pgWeight': '\\htmlClass{pg-weight}{#1}',
  },
};

function updateFile(path, content) {
  if (check) {
    if (!readFileSync(path).equals(Buffer.from(content))) {
      throw new Error(`${path} is out of date. Run npm run render:pg-math.`);
    }
    return;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

// Authors edit the TeX comments. The HTML and MathML between the output markers
// are checked in so GitHub Pages can serve the lesson without a build step.
const blockPattern = /^( +)<!-- pg-tex\n([\s\S]*?)\n\1-->\n\1<!-- pg-math-output -->\n[\s\S]*?\n\1<!-- \/pg-math-output -->/gm;
const inlinePattern = /<!-- pg-tex-inline (.*?) --><!-- pg-math-output -->.*?<!-- \/pg-math-output -->/g;

function renderPage(file) {
  const page = join(content, file);
  const source = readFileSync(page, 'utf8');
  if (!source.includes('<!-- pg-tex')) return;
  let count = 0;

  function render(latex, displayMode) {
    count += 1;
    return katex.renderToString(latex, { ...options, displayMode });
  }

  const rendered = source.replace(blockPattern, (_match, indent, tex) => {
    const latex = tex.split('\n').map(line => line.slice(indent.length)).join('\n').trim();
    const html = render(latex, true);
    return `${indent}<!-- pg-tex\n${tex}\n${indent}-->\n${indent}<!-- pg-math-output -->\n${indent}${html}\n${indent}<!-- /pg-math-output -->`;
  }).replace(inlinePattern, (_match, latex) => {
    const html = render(latex, false);
    return `<!-- pg-tex-inline ${latex} --><!-- pg-math-output -->${html}<!-- /pg-math-output -->`;
  });

  if (!count || count !== Array.from(source.matchAll(/<!-- pg-tex(?:\n|-inline )/g)).length) {
    throw new Error(`${file} has a formula missing its TeX or output markers.`);
  }
  updateFile(page, rendered);
  console.log(`${check ? 'Verified' : 'Rendered'} ${count} formula variants in ${file} with KaTeX ${katex.version}.`);
}

// The static page uses modern web fonts from the same release as the renderer.
const css = readFileSync(join(dist, 'katex.min.css'), 'utf8')
  .replace(/,url\(fonts\/[^)]*\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g, '');
updateFile(join(vendor, 'katex.min.css'), `/* KaTeX ${katex.version}, WOFF2 assets. See LICENSE. */\n${css}`);
updateFile(join(vendor, 'LICENSE'), readFileSync(join(packageDirectory, 'LICENSE')));
for (const name of readdirSync(join(dist, 'fonts')).filter(name => name.endsWith('.woff2'))) {
  updateFile(join(vendor, 'fonts', name), readFileSync(join(dist, 'fonts', name)));
}
for (const file of readdirSync(content, { recursive: true })) {
  if (file.endsWith('.html')) renderPage(file);
}
