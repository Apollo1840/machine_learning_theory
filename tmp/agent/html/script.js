const examples = {
  token: {
    state: '“请计算 17 × 23”，已有文本为“答案是”',
    action: '选择一个以“3”开头的 Token',
    result: '模型为下一步分配概率，解码规则从分布中选出一个 Token。'
  },
  tool: {
    state: '用户要求核对一段代码；当前对话包含源码和测试失败记录',
    action: '调用测试工具，并提交待运行的命令',
    result: '工具返回的输出成为新观察，下一步决策会以此更新。'
  },
  team: {
    state: '任务需要查证资料、实现代码并检查结果；团队已有分工',
    action: '委派一个检查者审阅候选实现',
    result: '角色选择也是动作；多主体共享目标，但各自看到的上下文可以不同。'
  }
};

document.querySelectorAll('[data-scale]').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-scale]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    const example = examples[button.dataset.scale];
    document.getElementById('state-text').textContent = example.state;
    document.getElementById('action-text').textContent = example.action;
    document.getElementById('demo-result').textContent = example.result;
  });
});

const chapterNav = document.querySelector('.course-nav');
const currentChapter = chapterNav.querySelector('[aria-current]');
if (currentChapter) {
  const navRight = chapterNav.getBoundingClientRect().right;
  chapterNav.scrollLeft = Math.max(0, currentChapter.getBoundingClientRect().right - navRight);
}

const topicSelector = document.querySelector('[data-topic-selector]');
const topicLinks = document.querySelectorAll('[data-topic-selector] a');
const topicTreeLinks = document.querySelectorAll('[data-topic-tree] a');
const lessons = document.querySelectorAll('.document > [data-lesson][id]');
const topicOutlines = document.querySelectorAll('[data-topic-toc]');
const outlineLinks = document.querySelectorAll('.page-toc a');
const pageTitle = document.title;

function showLesson() {
  const hash = window.location.hash;
  const target = document.getElementById(hash.slice(1));
  const selected = target?.closest('[data-lesson][id]') ?? lessons[0];
  if (topicSelector && selected) {
    const visibilityChanged = selected.hidden;
    for (const lesson of lessons) lesson.hidden = lesson !== selected;
    for (const link of topicLinks) {
      const group = link.dataset.topicGroup?.split(' ');
      if (link.hash === `#${selected.id}` || group?.includes(selected.id)) {
        link.setAttribute('aria-current', topicSelector.dataset.topicCurrent ?? 'true');
      }
      else link.removeAttribute('aria-current');
    }
    for (const link of topicTreeLinks) {
      const active = link.hash === `#${selected.id}`;
      link.classList.toggle('tree-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    for (const outline of topicOutlines) outline.hidden = outline.dataset.topicToc !== selected.id;
    document.title = selected === lessons[0] ? pageTitle : `${selected.querySelector('h1').textContent} · 兰台-agent`;
    let detailsOpened = false;
    for (let section = target?.closest('details'); section; section = section.parentElement.closest('details')) {
      if (!section.open) {
        section.open = true;
        detailsOpened = true;
      }
    }
    if (target === selected) scrollToLesson(selected);
    else if (target && (visibilityChanged || detailsOpened)) target.scrollIntoView();
  }
  for (const link of outlineLinks) {
    if (link.hash === hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function scrollToLesson(lesson) {
  const destination = topicSelector.dataset.topicScroll === 'lesson' ? lesson : topicSelector;
  destination.scrollIntoView();
}

showLesson();
window.addEventListener('hashchange', showLesson);

topicSelector?.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (link?.hash !== window.location.hash || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const lesson = document.querySelector('.document > [data-lesson]:not([hidden])');
  scrollToLesson(lesson ?? topicSelector);
});
