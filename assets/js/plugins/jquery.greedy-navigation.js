// Greedy navigation, adapted from http://codepen.io/lukejacksonn/pen/PwmwWV
const $nav = $('#site-nav');
const $btn = $nav.children('button');
const $visible = $nav.children('.visible-links');
const $menu = $nav.children('.hidden-links').attr('id', 'nav-overflow');
const $tail = $visible.children('.persist.tail');

function showMenu(open) {
  $menu.toggleClass('hidden', !open);
  $btn.toggleClass('close', open).attr('aria-expanded', String(open));
}

function updateNav() {
  // Remeasure at the current font size. A width saved before a breakpoint
  // or webfont change can leave a link underneath the menu button.
  const $links = $menu.children();
  if ($tail.length) $links.insertBefore($tail);
  else $visible.append($links);

  const width = $nav.width();
  const needsMenu = $visible.outerWidth() > width;
  $btn.toggleClass('hidden', !needsMenu);
  if (needsMenu) {
    const available = width - $btn.outerWidth() - 8;
    const items = $visible.children(':not(.persist)').get();
    while (items.length && $visible.outerWidth() > available) {
      $menu.prepend(items.pop());
    }
  } else {
    showMenu(false);
  }
  $btn.attr('count', $menu.children().length);
  document.documentElement.style.setProperty('--masthead-height', $('.masthead').outerHeight() + 'px');
}

$btn.attr({'aria-controls': 'nav-overflow', 'aria-label': 'More navigation links'})
  .on('click', event => {
    const opening = $menu.hasClass('hidden');
    showMenu(opening);
    if (opening && event.detail === 0) $menu.find('a').first().trigger('focus');
  });
$(document).on('click focusin', event => {
  if (!$nav[0].contains(event.target)) showMenu(false);
}).on('keydown', event => {
  if (event.key === 'Escape' && !$menu.hasClass('hidden')) {
    showMenu(false);
    $btn.trigger('focus');
  }
});

showMenu(false);
updateNav();
$(window).on('resize', updateNav);
if (document.fonts) document.fonts.ready.then(updateNav);
