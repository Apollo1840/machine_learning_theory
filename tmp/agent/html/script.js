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
const topicTabLists = [...document.querySelectorAll('[data-topic-tabs]')];
const courseSidebar = document.querySelector('[data-course-sidebar]');
const topicTrees = document.querySelectorAll('[data-topic-tree]');
const lessons = document.querySelectorAll('.document > [data-lesson][id]');
const topicOutlines = document.querySelectorAll('[data-topic-toc]');
const outlineLinks = document.querySelectorAll('.page-toc a');
const pageTitle = document.title;
const siteName = document.querySelector('.brand').textContent.trim();

function selectCourseLink(nav, lessonId, currentValue) {
  const active = nav.querySelector(`a[href="#${lessonId}"], a[data-topic-group~="${lessonId}"]`);
  for (const link of nav.querySelectorAll('a')) {
    if (link === active) link.setAttribute('aria-current', currentValue);
    else link.removeAttribute('aria-current');
    if (link.classList.contains('tree-link')) link.classList.toggle('tree-active', link === active);
  }
  return active;
}

function showLesson() {
  const hash = window.location.hash;
  const target = document.getElementById(hash.slice(1));
  const selected = target?.closest('[data-lesson][id]') ?? lessons[0];
  if (selected) {
    const visibilityChanged = selected.hidden;
    for (const lesson of lessons) lesson.hidden = lesson !== selected;
    if (topicSelector) {
      selectCourseLink(topicSelector, selected.id, topicSelector.dataset.topicCurrent ?? 'true');
    }
    for (const tabs of topicTabLists) {
      tabs.hidden = !selectCourseLink(tabs, selected.id, 'true');
    }
    for (const tree of topicTrees) {
      const activeLink = selectCourseLink(tree, selected.id, 'location');
      tree.hidden = !activeLink;
      for (const branch of tree.querySelectorAll('[data-topic-branch]')) {
        const active = branch.contains(activeLink);
        branch.querySelector('summary').classList.toggle('tree-active', active);
        if (active) branch.open = true;
      }
    }
    if (courseSidebar) {
      courseSidebar.hidden = !courseSidebar.querySelector('[data-topic-tree]:not([hidden])');
      courseSidebar.parentElement.classList.toggle('workspace--no-sidebar', courseSidebar.hidden);
    }
    for (const outline of topicOutlines) outline.hidden = outline.dataset.topicToc !== selected.id;
    document.title = selected === lessons[0] ? pageTitle : `${selected.querySelector('h1').textContent} · ${siteName}`;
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
  if (courseSidebar && !courseSidebar.hidden && getComputedStyle(courseSidebar).position === 'static') {
    window.scrollTo(0, 0);
    return;
  }

  const tabs = topicTabLists.find(nav => !nav.hidden);
  const destination = tabs ?? (!topicSelector || topicSelector.dataset.topicScroll === 'lesson' ? lesson : topicSelector);
  destination.scrollIntoView();
}

showLesson();
window.addEventListener('hashchange', showLesson);

for (const nav of [topicSelector, courseSidebar, ...topicTabLists]) {
  nav?.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link?.hash !== window.location.hash || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const lesson = document.querySelector('.document > [data-lesson]:not([hidden])');
    scrollToLesson(lesson ?? nav);
  });
}
