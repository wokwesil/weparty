/** Pages that turn their browser tab gold. */
export const GOLD_PAGES = /^\/(gold|sample-invite|e\/[^/]+\/invite)\/?$/;
/** Pages that turn it back to neon. */
export const NEON_PAGES = /^\/sample-invite-neon\/?$/;

/**
 * The site has two looks to compare: the original neon one, and black and gold.
 *
 *   /       neon (unchanged)
 *   /gold   black and gold
 *   /e/<code>/invite   black and gold too, and so are the steps after it
 *   /sample-invite     the same, with a made-up party
 *   /sample-invite-neon   that sample in neon, to compare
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
if(${GOLD_PAGES}.test(p))s.setItem(k,"gold");
else if(${NEON_PAGES}.test(p)||(p==="/"&&fresh))s.removeItem(k);
if(s.getItem(k)==="gold")document.documentElement.dataset.look="gold";
}catch(e){if(${GOLD_PAGES}.test(location.pathname))document.documentElement.dataset.look="gold"}})()`;
