/* Vex RP shortcodes v1.0 | Trigger Warning | scoped DOM renderer */
(function (global) {
  'use strict';
  if (global.VexPosts) { global.VexPosts.scan(); return; }
  const BASE = 'https://vexvaudlain.github.io/vex-profile-framework/';
  const CSS = BASE + 'css/vex-posts.v1.css';
  const JS = BASE + 'js/vex-posts.v1.js';
  const groups = {djinn:22,draka:6,golem:23,human:8,mireling:21,shifter:9,sidhe:7,sith:17,vampire:10,vespera:15,vyrhound:18,werewolf:11,witch:12};
  const token = /\[(\/?)(vexpost|frame[123]|[123]frame|frame|split|translations|translation|meta|pill|note)(?:=([^\]\r\n]*))?\]/gi;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if(cls) e.className=cls; if(text!=null)e.textContent=text; return e; };
  const fail = s => {throw new Error(s);};
  const canonical = name => /^[123]frame$/.test(name) ? 'frame'+name[0] : name;
  const whitespace = n => n.nodeType===3 ? !n.textContent.trim() : n.nodeType===1 && (n.tagName==='BR'||(!n.matches('img,video,iframe,hr,input,svg,object,embed,canvas') && Array.from(n.childNodes).every(whitespace)));
  function trimEdges(root) {
    while(root.firstChild && whitespace(root.firstChild)) root.firstChild.remove();
    while(root.lastChild && whitespace(root.lastChild)) root.lastChild.remove();
    if(root.firstChild?.nodeType===3) root.firstChild.data=root.firstChild.data.trimStart();
    if(root.lastChild?.nodeType===3) root.lastChild.data=root.lastChild.data.trimEnd();
    return root;
  }
  function tokens(root) {
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; const out=[];
    while((n=w.nextNode())) {
      if(n.parentElement?.closest('pre,code,script,style,textarea,.codeblock,.quotemain,blockquote')) continue;
      token.lastIndex=0; let m;
      while((m=token.exec(n.data))) out.push({name:canonical(m[2].toLowerCase()),close:!!m[1],arg:m[3],start:[n,m.index],end:[n,m.index+m[0].length],raw:m[0]});
    } return out;
  }
  function slice(a,b) {const r=document.createRange();r.setStart(...a);r.setEnd(...b);return r.cloneContents();}
  function tree(root) {
    const top={name:'root',innerStart:[root,0],innerEnd:[root,root.childNodes.length],children:[]};const stack=[top];
    for(const t of tokens(root)) {
      const p=stack.at(-1);
      if(t.close) {
        if(stack.length===1 || !(p.name===t.name || (t.name==='frame' && /^frame[123]$/.test(p.name)))) fail('Unexpected '+t.raw+'.');
        if(t.arg!=null) fail('Closing tags cannot have arguments.');
        p.innerEnd=t.start;p.end=t.end;stack.pop();continue;
      }
      if(t.name==='frame') fail('Use [frame1], [frame2] or [frame3].');
      if(t.arg!=null && !['note','pill'].includes(t.name)) fail('Only [note=Heading] and [pill=Text] accept arguments.');
      const allowed = {root:['vexpost'],vexpost:['frame1','frame2','frame3','split','translations','meta','note'],translations:['translation'],meta:['pill']}[p.name]||[];
      if(!allowed.includes(t.name)) fail(t.raw+' is not valid inside '+p.name+'.');
      const node={...t,innerStart:t.end,children:[]};p.children.push(node);
      if(t.name==='split'||(t.name==='pill'&&t.arg!=null)) {node.innerEnd=t.end;} else stack.push(node);
    }
    if(stack.length!==1) fail('Missing closing tag for ['+stack.at(-1).name+'].');
    if(top.children.length!==1 || top.children[0].name!=='vexpost') fail('Use one [vexpost]...[/vexpost] wrapper.');
    const post=top.children[0];
    if(!Array.from(slice(top.innerStart,post.start).childNodes).every(whitespace)||!Array.from(slice(post.end,top.innerEnd).childNodes).every(whitespace)) fail('Put all post content inside [vexpost].');
    return post;
  }
  function raw(n){return trimEdges(slice(n.innerStart,n.innerEnd));}
  function gaps(n,fn){let cursor=n.innerStart;for(const child of n.children){fn(slice(cursor,child.start),null);fn(null,child);cursor=child.end;}fn(slice(cursor,n.innerEnd),null);}
  function requireBlank(f,where){if(!Array.from(f.childNodes).every(whitespace)) fail('Use only the supported components '+where+'.');}
  function divider(){const d=el('div','vex-post-divider');d.setAttribute('aria-hidden','true');d.append(el('span'));return d;}
  function formatRow(n){
    const row=el('span','vex-post-translation');row.append(raw(n));
    const w=document.createTreeWalker(row,NodeFilter.SHOW_TEXT);let t;
    while((t=w.nextNode())){const i=t.data.indexOf('|');if(i<0)continue;
      const left=trimEdges(slice([row,0],[t,i]));const right=trimEdges(slice([t,i+1],[row,row.childNodes.length]));
      const phrase=el('span','vex-post-phrase');phrase.append(left);row.replaceChildren(phrase,document.createTextNode(' | '),right);break;
    }return row;
  }
  function box(n){const b=el('div','vex-post-translations');b.append(el('span','vex-post-note-title',n.name==='translations'?'Translations':(n.arg?.trim()||'OOC Note')));
    if(n.name==='note'){const row=el('span','vex-post-translation');row.append(raw(n));b.append(row);return b;}
    if(!n.children.length){const row=el('span','vex-post-translation');row.append(raw(n));b.append(row);return b;}
    gaps(n,(f,c)=>{if(c)b.append(formatRow(c));else requireBlank(f,'inside [translations] (or omit individual [translation] tags entirely)');});return b;
  }
  function meta(n){const b=el('div','vex-post-meta');gaps(n,(f,c)=>{if(c){const chip=el('span','vex-post-chip');if(c.arg!=null)chip.textContent=c.arg.trim();else chip.append(raw(c));if(!Array.from(chip.childNodes).every(whitespace))b.append(chip);}else requireBlank(f,'inside [meta]');});return b;}
  function gallery(n){const count=Number(n.name.at(-1)), b=el('div','vex-post-images vex-post-images-'+count), f=raw(n);const imgs=Array.from(f.querySelectorAll('img'));
    if(imgs.length!==count) fail('['+n.name+'] needs exactly '+count+' [img]...[/img] image(s); found '+imgs.length+'.');
    for(const image of imgs)b.append(image);requireBlank(f,'inside ['+n.name+'] (images only)');return b;
  }
  function render(root){
    const post=tree(root), outer=el('div','vex-post'), frame=el('div','vex-post-frame'), body=el('div','vex-post-body');
    const footer=[];let header=null,split=false,afterBody=false;
    gaps(post,(f,n)=>{if(!n){if(afterBody)requireBlank(f,'after the separator/footer');else body.append(f);return;}
      if(/^frame[123]$/.test(n.name)){if(header||afterBody||!Array.from(body.childNodes).every(whitespace))fail('Place one image frame before your narrative.');header=gallery(n);return;}
      if(n.name==='split'){if(split||afterBody)fail('Use [split] once, before footer components.');split=true;afterBody=true;return;}
      afterBody=true;footer.push(n.name==='meta'?meta(n):box(n));
    });
    trimEdges(body);if(header)frame.append(header);frame.append(body,divider(),...footer);outer.append(frame);return outer;
  }
  // Existing forum BR elements are preserved. Raw newlines (e.g. if dohtml leaves them as text) become BRs only when no BR already represents that boundary.
  function normalizeNewlines(root){const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const texts=[];let n;while((n=walker.nextNode()))if(!n.parentElement?.closest('pre,code,script,style,textarea'))texts.push(n);
    for(const t of texts){if(!/[\r\n]/.test(t.data))continue;let s=t.data.replace(/\r\n?/g,'\n');if(t.previousSibling?.nodeName==='BR')s=s.replace(/^\n/,'');if(t.nextSibling?.nodeName==='BR')s=s.replace(/\n$/,'');const f=document.createDocumentFragment();s.split('\n').forEach((part,i)=>{if(i)f.append(el('br'));if(part)f.append(document.createTextNode(part));});t.replaceWith(f);}
    return root;
  }
  function ensureCSS(){if(!Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some(l=>l.href.split('?')[0]===CSS)){const link=el('link');link.rel='stylesheet';link.href=CSS;document.head.append(link);}}
  function scan(){const sources=document.querySelectorAll('.vex-post-source:not([data-vex-rendered])');if(!sources.length)return;ensureCSS();for(const source of sources){source.dataset.vexRendered='true';try{const result=render(source);normalizeNewlines(result.querySelector('.vex-post-body'));result.querySelectorAll('.vex-post-translation').forEach(normalizeNewlines);source.replaceWith(result);}catch(e){const msg=el('div','vex-post-error','Vex post: '+e.message);msg.setAttribute('role','status');source.prepend(msg);console.warn('[VexPosts]',e);}}}
  // Composer-only native BBCode approximation; never used on live forum markup.
  const native=/\[(\/?)(b|i|u|s|url|img|warn|quote|code|djinn|draka|golem|human|mireling|shifter|sidhe|sith|vampire|vespera|vyrhound|werewolf|witch)(?:=([^\]\r\n]*))?\]/gi;
  function safeURL(x){try{const u=new URL(x.trim());if(['https:','http:'].includes(u.protocol))return u.href;}catch{}return null;}
  function nativeDOM(text,mode='preview') {
    const root=el('div');let pos=0;const stack=[{name:'root',node:root}];const rx=new RegExp(native.source,'gi');let m;
    const append=x=>stack.at(-1).node.append(document.createTextNode(x));
    while((m=rx.exec(text))){append(text.slice(pos,m.index));pos=rx.lastIndex;const name=m[2].toLowerCase();
      if(m[1]){if(stack.at(-1).name===name)stack.pop();else append(m[0]);continue;}
      if(name==='img'||name==='code'){const end=new RegExp('\\[/'+name+'\\]','gi');end.lastIndex=pos;const z=end.exec(text);if(!z){append(m[0]);continue;}const value=text.slice(pos,z.index);pos=rx.lastIndex=end.lastIndex;
        if(name==='code'){const c=el('code',null,value);if(mode==='export')c.textContent='[code]'+value+'[/code]';stack.at(-1).node.append(c);continue;}
        const img=el('img');const url=safeURL(value);if(url)img.src=url;else if(/^IMAGE_URL(?:_\d+)?$/i.test(value.trim())){img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300"><rect width="100%" height="100%" fill="#263b43"/><text x="50%" y="50%" text-anchor="middle" fill="#aab7ba" font-size="16">SCENE IMAGE</text></svg>');img.dataset.placeholder='true';}else fail('Image URL must start with https:// or http://.');img.alt='Scene image';stack.at(-1).node.append(img);continue;
      }
      let node;
      if(groups[name])node=el('span','tw-dialogue grp-'+groups[name]);
      else if(name==='url'){node=el('a');const url=safeURL(m[3]||'');if(url)node.href=url;else if(m[3])fail('Link URL must start with https:// or http://.');node.target='_blank';node.rel='noopener noreferrer';}
      else if(name==='warn')node=el('div','preview-warning');else if(name==='quote')node=el('blockquote');else node=el(name);
      stack.at(-1).node.append(node);stack.push({name,node});
    }append(text.slice(pos));if(stack.length!==1)fail('Unclosed native BBCode: ['+stack.at(-1).name+'].');
    root.querySelectorAll('a:not([href])').forEach(a=>{const u=safeURL(a.textContent);if(u)a.href=u;});return root;
  }
  function preview(text){const result=render(nativeDOM(text));normalizeNewlines(result.querySelector('.vex-post-body'));result.querySelectorAll('.vex-post-translation').forEach(normalizeNewlines);return result;}
  // Keep native BBCode as source for export, rather than approximating forum-specific markup.
  function exportCode(text){if(/\[\/?dohtml\]/i.test(text))fail('Do not include [dohtml] in the composer.');const result=preview(text);if(result.querySelector('[data-placeholder]'))fail('Replace all IMAGE_URL placeholders before copying.');return '[dohtml]<div class="vex-post-source">'+text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</div><script src="'+JS+'"><\/script>[/dohtml]';}
  // Static fallback: protect native non-image BBCode as text while the shared parser compiles Vex tags.
  function staticCode(text){exportCode(text);const root=el('div');let p=0;const rx=/\[(img|code|quote)(?:=[^\]\r\n]*)?\]([\s\S]*?)\[\/\1\]/gi;let m;while((m=rx.exec(text))){root.append(document.createTextNode(text.slice(p,m.index)));if(m[1].toLowerCase()==='img'){const img=el('img');img.src=safeURL(m[2]);img.alt='Scene image';root.append(img);}else{const c=el('code',null,m[0]);c.dataset.vexNative='true';root.append(c);}p=rx.lastIndex;}root.append(document.createTextNode(text.slice(p)));const result=render(root);result.querySelectorAll('[data-vex-native]').forEach(c=>c.replaceWith(document.createTextNode(c.textContent)));return '[dohtml]<link rel="stylesheet" href="'+CSS+'">'+result.outerHTML+'[/dohtml]';}
  global.VexPosts={scan,render,preview,exportCode,staticCode,groups,BASE,normalizeNewlines};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan,{once:true});else scan();
})(window);
