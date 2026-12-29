// Gộp src/ thành một file index.html. Chạy: npm install && node build.mjs
import {readFileSync as r,writeFileSync as w} from 'node:fs';import {transformSync} from 'esbuild';
const f=n=>r(new URL('src/'+n,import.meta.url),'utf8'),ver=process.env.VER||new Date(Date.now()+7*36e5).toISOString().slice(0,16).replace(/[-:]/g,'').replace('T','-');
// chrome69: trình duyệt của tivi Samsung đời 2020
const js=transformSync(`{const VER=${JSON.stringify(ver)},DATA=${f('data.json')};\n${['app1.js','parse.js','app2.js','app3.js','app4.js','app5.js'].map(f).join('\n')}}`,{target:'chrome69',minifyWhitespace:true,minifySyntax:true,charset:'utf8'}).code.replace(/<\/script/g,'<\\/script'),css=transformSync(f('style.css'),{loader:'css',target:'chrome69',minify:true}).code;
w(new URL('index.html',import.meta.url),`${f('head.html')}<style>${css}</style></head><body>\n${f('body.html')}\n${f('lib.html')}\n<script>${js}</script></body></html>\n`);
for(const[a,b]of[['src/mp3-worker.js','mp3-worker.js'],['node_modules/@breezystack/lamejs/dist/lamejs.iife.js','lamejs.iife.js'],['node_modules/signalsmith-stretch/SignalsmithStretch.js','signalsmith-stretch.js']])w(new URL(b,import.meta.url),r(new URL(a,import.meta.url)));
w(new URL('ver.txt',import.meta.url),ver+'\n');w(new URL('rieng-tu.html',import.meta.url),f('rieng-tu.html'));console.log(ver);
