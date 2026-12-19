/* ==========================================================================
   Various functions that we want to use within the template
   ========================================================================== */

/*jslint es6 */
'use strict';

// Constants for CDNs
const PLOTLY_URL = "https://cdn.jsdelivr.net/npm/plotly.js@3.6.0/dist/plotly.min.js";
const MERMAID_URL = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";

const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
let themeSetting;
try {
  themeSetting = localStorage.getItem('theme');
} catch {
  // Storage may be blocked. Keep the user's choice for this page.
}

function determineComputedTheme() {
  if (themeSetting === 'dark' || themeSetting === 'light') return themeSetting;
  return colorScheme.matches ? 'dark' : 'light';
}

function setTheme() {
  const dark = determineComputedTheme() === 'dark';
  if (dark) $('html').attr('data-theme', 'dark');
  else $('html').removeAttr('data-theme');
  $('#theme-icon').toggleClass('fa-moon', dark).toggleClass('fa-sun', !dark);
  $('#theme-toggle a').attr('aria-pressed', String(dark));
  $('meta[name="theme-color"]').attr('content',
    getComputedStyle(document.body).backgroundColor);
  if (window.Plotly) redrawPlotly();
}

function toggleTheme() {
  themeSetting = determineComputedTheme() === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('theme', themeSetting);
  } catch {
    // The toggle still works when preferences cannot be saved.
  }
  setTheme();
}

// Defer the loading of Mermaid to only if there is a field on the page to be rendered
let mermaidElements = document.querySelectorAll("pre>code.language-mermaid");
if (mermaidElements.length > 0) {
  document.addEventListener("readystatechange", function() {
    // Append the Mermaid module to the DOM
    const moduleScript = document.createElement('script');
    moduleScript.type = 'module';
    moduleScript.textContent = `
      import mermaid from '${MERMAID_URL}';
      mermaid.initialize({startOnLoad:true, theme:'default'});
      await mermaid.run({querySelector:'code.language-mermaid'});
    `;
    document.body.appendChild(moduleScript);
  });
}

/* ==========================================================================
   Plotly integration script so that Markdown codeblocks will be rendered
   ========================================================================== */

// Read the Plotly data from the code block, hide it, and render the chart as new node. This allows for the
// JSON data to be retrieve when the theme is switched. The listener should only be added if the data is
// actually present on the page.
//
// NOTE that plotlyDarkLayout and plotlyLightLayout will be exposed in the minimized file
let plotlyElements = document.querySelectorAll("pre>code.language-plotly");
if (plotlyElements.length > 0) {
  document.addEventListener("readystatechange", function() {
    // Return if not ready
    if (document.readyState !== "complete") {
      return;
    }

    // Prepare to load Plotly from the CDN
    const script = document.createElement('script');
    script.src = PLOTLY_URL;
    script.async = true;

    // Once loaded, update the page elements to work with it
    script.onload = function() {
      plotlyElements.forEach(function(elem) {
        // Parse the Plotly JSON data and hide it
        let jsonData = JSON.parse(elem.textContent);
        elem.parentElement.classList.add("hidden");

        // Add the Plotly node
        let chartElement = document.createElement("div");
        elem.parentElement.after(chartElement);

        // Set the theme for the plot and render it
        const theme = (determineComputedTheme() === "dark") ? plotlyDarkLayout : plotlyLightLayout;
        if (jsonData.layout) {
          jsonData.layout.template = (jsonData.layout.template) ? { ...theme, ...jsonData.layout.template } : theme;
        } else {
          jsonData.layout = { template: theme };
        }
        Plotly.react(chartElement, jsonData.data, jsonData.layout);
      });
    }

    // Add the script to the document
    document.head.appendChild(script);
  });
}

function redrawPlotly() {
  plotlyElements.forEach(function(elem) {
    // Parse the Plotly JSON data
    let jsonData = JSON.parse(elem.textContent);

    // Get the Plotly node
    let chartElement = $(elem).parent().next().get(0);

    // Set the theme for the plot and render it
    const theme = (determineComputedTheme() === "dark") ? plotlyDarkLayout : plotlyLightLayout;
    if (jsonData.layout) {
      jsonData.layout.template = (jsonData.layout.template) ? { ...theme, ...jsonData.layout.template } : theme;
    } else {
      jsonData.layout = { template: theme };
    }
    Plotly.react(chartElement, jsonData.data, jsonData.layout);
  });
}

/* ==========================================================================
   Actions that should occur when the page has been fully loaded
   ========================================================================== */

$('#theme-toggle a').removeAttr('aria-labelledby')
  .attr({'aria-label': 'Dark mode', tabindex: 0})
  .on('click', toggleTheme)
  .on('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) toggleTheme();
    }
  });
setTheme();
if (colorScheme.addEventListener) colorScheme.addEventListener('change', setTheme);
else colorScheme.addListener(setTheme);

const $follow = $('.author__urls-wrapper button');
function showFollow(open) {
  $follow.toggleClass('open', open).attr('aria-expanded', String(open));
}

showFollow(false);
$follow.on('click', () => showFollow(!$follow.hasClass('open')));
$(document).on('click focusin', event => {
  if (!$(event.target).closest('.author__urls-wrapper').length) showFollow(false);
}).on('keydown', event => {
  if (event.key === 'Escape' && $follow.hasClass('open')) {
    showFollow(false);
    $follow.trigger('focus');
  }
});
$(window).on('resize', () => {
  if (!$follow.is(':visible')) showFollow(false);
});
