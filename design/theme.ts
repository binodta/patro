/**
 * The reader's light or dark theme, the same on every page of both sites
 * (.arch/0028). Two small inline scripts, so a page needs no extra request:
 *
 * - `themeHead`, in every page's <head>, before anything paints: applies the
 *   saved choice as data-theme on <html> (design/tokens.css keys its colours
 *   on it) and points the browser's bar colour (theme-color) at it.
 * - `themeSwitch`, after the header's `.theme-switch` button: shows the
 *   button, and on a tap switches and saves the choice.
 *
 * A choice, once made, is kept under "patro-theme" in localStorage until the
 * reader switches again, whatever the device does later (a phone that turns
 * dark at night stays light if the reader chose light). Until the reader
 * first chooses, the page follows the device. A choice made in another tab,
 * or on another page before Back brings this one out of the browser's
 * back/forward cache, is applied here too.
 *
 * Embeds (/embed/*) ignore it: they take ?theme= from the site that frames
 * them, or follow the device (EmbedFrame.astro). Without JavaScript the page
 * follows the device and the button stays hidden.
 *
 * The scripts are plain ES5 strings, run inline by the layouts with
 * set:html, and tested in theme.test.ts.
 */

/** The storage key, shared by the calendar and the tools. */
export const THEME_KEY = "patro-theme";

/** The browser's bar colour for each theme: tokens.css's --paper. */
export const BAR = { light: "#fafaf8", dark: "#121212" } as const;

/** The two <meta name="theme-color"> tags, before `themeHead` in the head. */
export const themeColorMeta = [
  { content: BAR.light, media: "(prefers-color-scheme: light)" },
  { content: BAR.dark, media: "(prefers-color-scheme: dark)" },
];

export const themeHead = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t;var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++)m[i].content=t==="dark"?"${BAR.dark}":"${BAR.light}"}}catch(e){}})();`;

export const themeSwitch = `(function(){
var button=document.querySelector(".theme-switch");
if(!button)return;
var root=document.documentElement;
var system=matchMedia("(prefers-color-scheme: dark)");
function isDark(){return root.dataset.theme?root.dataset.theme==="dark":system.matches}
function show(){
var dark=isDark();
button.setAttribute("aria-pressed",String(dark));
var m=document.querySelectorAll('meta[name="theme-color"]');
for(var i=0;i<m.length;i++)m[i].content=dark?"${BAR.dark}":"${BAR.light}";
}
function load(){
var t;
try{t=localStorage.getItem("${THEME_KEY}")}catch(e){return}
if(t==="dark"||t==="light")root.dataset.theme=t;else delete root.dataset.theme;
show();
}
button.addEventListener("click",function(){
var want=isDark()?"light":"dark";
root.dataset.theme=want;
try{localStorage.setItem("${THEME_KEY}",want)}catch(e){}
show();
});
system.addEventListener("change",show);
addEventListener("storage",function(e){if(e.key==="${THEME_KEY}"||e.key===null)load()});
addEventListener("pageshow",function(e){if(e.persisted)load()});
button.hidden=false;
show();
})();`;
