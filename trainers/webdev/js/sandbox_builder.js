/**
 * Strict Sandboxed iframe srcdoc builder for Webentwicklung-Trainer.
 * - Fixed CSP before student content (zero external CDN/tracking)
 * - Toggleable CSS / Bootstrap / JS layers
 * - Bounded DOM tree & CSS Box-Model probe communicating via postMessage
 * - Optional 12-column Bootstrap Grid Overlay
 */

import { BOOTSTRAP_LITE_CSS } from './bootstrap_lite.js';

export const STRICT_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'";

function escapeClosingTag(str, tag) {
  return String(str || '').replace(new RegExp(`</${tag}`, 'gi'), `<\\/${tag}`);
}

function stripInlineHtmlJs(html) {
  return String(html || '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<script\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}

export function buildSandboxSrcdoc({
  html = '',
  css = '',
  js = '',
  enableCss = true,
  enableBootstrap = true,
  enableJs = true,
  showGridOverlay = false,
  showBoxModel = false,
}) {
  const safeHtml = enableJs ? String(html || '') : stripInlineHtmlJs(html);
  const safeCss = escapeClosingTag(css, 'style');
  const safeJs = escapeClosingTag(js, 'script');

  const overlayCss = `
#__grid_overlay{position:fixed;inset:0;pointer-events:none;z-index:9998;display:${showGridOverlay ? 'grid' : 'none'};grid-template-columns:repeat(12,1fr);gap:8px;padding:0 12px}
#__grid_overlay div{background:rgba(244,63,94,.12);border-left:1px dashed rgba(244,63,94,.45);border-right:1px dashed rgba(244,63,94,.45)}
#__box_overlay{position:fixed;pointer-events:none;z-index:9999;display:none;box-sizing:border-box}
`;

  const probeScript = `
(function(){
  const MAX_NODES = 140;
  const MAX_DEPTH = 7;
  let count = 0;

  function send(type, payload){
    try { window.parent.postMessage({ source: 'webdev-sandbox', type, payload }, '*'); } catch(e){}
  }

  function serializeNode(el, depth){
    if (!el || depth > MAX_DEPTH || count >= MAX_NODES) return null;
    if (el.id === '__grid_overlay' || el.id === '__box_overlay') return null;
    count++;
    const children = [];
    for (const ch of el.children || []) {
      const s = serializeNode(ch, depth + 1);
      if (s) children.push(s);
    }
    const directText = Array.from(el.childNodes || [])
      .filter(n => n.nodeType === 3)
      .map(n => n.textContent.trim())
      .filter(Boolean)
      .join(' ')
      .slice(0, 40);
    return {
      tag: (el.tagName || '').toLowerCase(),
      id: el.id || '',
      classes: typeof el.className === 'string' ? el.className.trim().slice(0, 60) : '',
      text: directText,
      children,
    };
  }

  function publishDom(){
    count = 0;
    const tree = serializeNode(document.getElementById('__student_root'), 0);
    send('dom', { tree, nodeCount: count });
  }

  const origLog = console.log;
  const origErr = console.error;
  console.log = function(...args){
    send('console', { level: 'log', text: args.map(a => String(a)).join(' ').slice(0, 240) });
    origLog.apply(console, args);
  };
  console.error = function(...args){
    send('console', { level: 'error', text: args.map(a => String(a)).join(' ').slice(0, 240) });
    origErr.apply(console, args);
  };
  window.addEventListener('error', function(ev){
    send('console', { level: 'error', text: 'JS Fehler: ' + (ev.message || 'Unbekannt') });
  });

  document.addEventListener('click', function(ev){
    const t = ev.target;
    if (!t || t.id === '__grid_overlay') return;
    send('event', {
      kind: 'click',
      tag: (t.tagName || '').toLowerCase(),
      id: t.id || '',
      classes: typeof t.className === 'string' ? t.className.trim() : '',
    });
    setTimeout(publishDom, 40);
  }, true);

  const boxOverlay = document.getElementById('__box_overlay');
  const boxEnabled = ${showBoxModel ? 'true' : 'false'};
  if (boxEnabled) {
    document.addEventListener('mousemove', function(ev){
      const t = ev.target;
      if (!t || t === document.body || t === document.documentElement || t.id === '__student_root' || t.id === '__grid_overlay') {
        boxOverlay.style.display = 'none';
        return;
      }
      const r = t.getBoundingClientRect();
      const cs = window.getComputedStyle(t);
      const mt = parseFloat(cs.marginTop) || 0, mr = parseFloat(cs.marginRight) || 0, mb = parseFloat(cs.marginBottom) || 0, ml = parseFloat(cs.marginLeft) || 0;
      const pt = parseFloat(cs.paddingTop) || 0, pr = parseFloat(cs.paddingRight) || 0, pb = parseFloat(cs.paddingBottom) || 0, pl = parseFloat(cs.paddingLeft) || 0;
      const bt = parseFloat(cs.borderTopWidth) || 0;
      boxOverlay.style.display = 'block';
      boxOverlay.style.left = (r.left - ml) + 'px';
      boxOverlay.style.top = (r.top - mt) + 'px';
      boxOverlay.style.width = (r.width + ml + mr) + 'px';
      boxOverlay.style.height = (r.height + mt + mb) + 'px';
      boxOverlay.style.borderTop = mt + 'px solid rgba(251,146,60,0.45)';
      boxOverlay.style.borderRight = mr + 'px solid rgba(251,146,60,0.45)';
      boxOverlay.style.borderBottom = mb + 'px solid rgba(251,146,60,0.45)';
      boxOverlay.style.borderLeft = ml + 'px solid rgba(251,146,60,0.45)';
      boxOverlay.style.boxShadow = 'inset 0 0 0 ' + Math.max(2, pt) + 'px rgba(74,222,128,0.45)';
      send('box', {
        tag: (t.tagName || '').toLowerCase(),
        id: t.id || '',
        classes: typeof t.className === 'string' ? t.className.trim() : '',
        width: Math.round(r.width),
        height: Math.round(r.height),
        margin: [Math.round(mt), Math.round(mr), Math.round(mb), Math.round(ml)],
        border: Math.round(bt),
        padding: [Math.round(pt), Math.round(pr), Math.round(pb), Math.round(pl)],
      });
    });
  }

  window.addEventListener('DOMContentLoaded', function(){
    publishDom();
    const obs = new MutationObserver(function(){ publishDom(); });
    const root = document.getElementById('__student_root');
    if (root) obs.observe(root, { childList: true, subtree: true, attributes: true, characterData: true });
  });
})();
`;

  const gridCols = '<div></div>'.repeat(12);

  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${STRICT_CSP}">
<style>${enableBootstrap ? BOOTSTRAP_LITE_CSS : 'body{margin:12px;font-family:system-ui,sans-serif;background:#fff;color:#111}'}</style>
<style>${enableCss ? safeCss : ''}</style>
<style>${overlayCss}</style>
</head>
<body>
<div id="__grid_overlay">${gridCols}</div>
<div id="__box_overlay"></div>
<div id="__student_root">${safeHtml}</div>
<script>${probeScript}</script>
${enableJs ? `<script>try{\n${safeJs}\n}catch(err){console.error('JS Fehler: '+err.message);}</script>` : ''}
</body>
</html>`;
}
