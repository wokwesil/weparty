/**
 * The site has two looks to compare: the original neon one, and black and gold.
 *
 *   /       neon (unchanged)
 *   /gold   black and gold
 *
 * Opening /gold keeps that browser tab gold while you move around the app.
 * It is per tab on purpose, so the two links can sit side by side on one
 * phone or laptop. Typing in or tapping the normal home link goes back to neon.
 * The colours are in globals.css under html[data-look="gold"].
 *
 * Runs in <head> before the page is drawn, so there is no flash of neon.
 */
export const LOOK_SCRIPT = `(function(){try{
var s=sessionStorage,k="weparty-look",p=location.pathname;
var n=performance.getEntriesByType("navigation")[0];
var fresh=(!n||n.type==="navigate")&&document.referrer.indexOf(location.origin+"/")!==0;
if(p==="/gold")s.setItem(k,"gold");
else if(p==="/"&&fresh)s.removeItem(k);
if(s.getItem(k)==="gold")document.documentElement.dataset.look="gold";
}catch(e){if(location.pathname==="/gold")document.documentElement.dataset.look="gold"}})()`;
