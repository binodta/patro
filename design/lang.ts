/**
 * The reader's language, kept on every page of both sites (.arch/0029), the
 * way the theme is (design/theme.ts).
 *
 * A tap on a page's language switch (an <a data-lang="ne|en">) saves that
 * language under "patro-lang" in localStorage. From then on a page in the
 * other language that has a twin goes to it before it paints, keeping its
 * query and hash: the home-screen app's start page, a typed 400bc.com/calendar,
 * a link someone shared in the other language. Until the reader first taps,
 * nothing is saved and every page opens in its own language, as before.
 *
 * Search engines and readers without JavaScript or storage get each page as
 * it is. Pages with no twin (a tool in one language, the not-found pages)
 * never move. A page brought back by Back, from the browser's back/forward
 * cache, checks again.
 *
 * `langHead` gives the one plain ES5 script, inlined in each page's <head>
 * with set:html; tested in apps/tools/src/lib/lang.test.ts.
 */

/** The storage key, shared by the calendar and the tools. */
export const LANG_KEY = "patro-lang";

/** This page's script: its language, and its twin's path in the other one (null when none). */
export function langHead(lang: "ne" | "en", twin: string | null): string {
  return `(function(){var here=${JSON.stringify(lang)},twin=${JSON.stringify(twin)},root=document.documentElement;
function go(){var l;try{l=localStorage.getItem("${LANG_KEY}")}catch(e){return}
if(twin&&(l==="ne"||l==="en")&&l!==here&&location.pathname!==twin){root.style.visibility="hidden";location.replace(twin+location.search+location.hash)}else if(root.style.visibility)root.style.visibility=""}
go();
addEventListener("pageshow",function(e){if(e.persisted)go()});
document.addEventListener("click",function(e){var a=e.target&&e.target.closest?e.target.closest("a[data-lang]"):null;if(!a)return;var l=a.getAttribute("data-lang");if(l==="ne"||l==="en")try{localStorage.setItem("${LANG_KEY}",l)}catch(x){}},true);
})();`;
}
