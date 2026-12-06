import React from 'react';
export default function SignTypeIcon({name=''}){
  const n=name.toLocaleLowerCase('ru-RU');
  let content;
  if(/неон/.test(n))content=<><path d="M3 16 7 6l4 12L15 6l6 10"/><path d="M3 20h18" opacity=".35"/></>;
  else if(/жидк|жа\)/.test(n))content=<><path d="M12 3c-2 4-7 8-7 12a7 7 0 0 0 14 0c0-4-5-8-7-12Z"/><path d="M9 15a3 3 0 0 0 3 3"/></>;
  else if(/букв/.test(n))content=<><path d="m5 20 7-16 7 16M8 14h8"/>{/ал\.|алюм/.test(n)&&<path d="m15 4 7 16" opacity=".55"/>}{/свет\.борт/.test(n)&&<path d="M2 9H0m24 0h-2M3 3l1 2m16 0 1-2"/>}</>;
  else if(/инкрустац/.test(n))content=<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 15 5-7 5 7M9 13h6"/></>;
  else if(/короб|лайтбокс/.test(n))content=<><path d="m3 7 6-3 12 3v11l-6 3-12-3V7Zm0 0 12 3 6-3M15 10v11"/></>;
  else if(/рам/.test(n))content=<><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M7 3v18M17 3v18M3 7h18M3 17h18" opacity=".5"/></>;
  else if(/стенд/.test(n))content=<><rect x="4" y="3" width="16" height="14" rx="1"/><path d="M8 17v4m8-4v4M7 7h10M7 11h4m3 0h3"/></>;
  else if(/пл[её]н/.test(n))content=<><path d="M7 5h12v13a3 3 0 0 1-6 0V8a3 3 0 0 0-6 0H4a3 3 0 0 1 3-3ZM4 8h9M7 12v7h6"/></>;
  else if(/баннер/.test(n))content=<><path d="M4 3v18m16-18v18M4 5h16v12H4"/><path d="M8 9h8m-8 4h5"/></>;
  else if(/таблич/.test(n))content=<><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h12M6 13h8"/></>;
  else if(/композит|фасад/.test(n))content=<><path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4"/></>;
  else content=<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 14h6"/></>;
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{content}</svg>;
}
