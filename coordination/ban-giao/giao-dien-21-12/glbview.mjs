// node glbview.mjs <site> <out.png> <file.glb> [yaw]
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, resolve } from 'node:path';
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const SITE=resolve(process.argv[2]),OUT=resolve(process.argv[3]),F=process.argv[4],YAW=+(process.argv[5]||0);
const page=`<html><body style="margin:0;background:#888"><script type="importmap">{"imports":{"three":"./lib/three/0.170.0/build/three.module.min.js","three/addons/":"./lib/three/0.170.0/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const r=new THREE.WebGLRenderer({antialias:true});r.setSize(600,800);document.body.appendChild(r.domElement);
const s=new THREE.Scene();s.add(new THREE.HemisphereLight(0xffffff,0x666666,2.5));const d=new THREE.DirectionalLight(0xffffff,1.5);d.position.set(1,2,3);s.add(d);
new GLTFLoader().load('${F}',g=>{const o=g.scene;o.rotation.y=${YAW};s.add(o);const b=new THREE.Box3().setFromObject(o);const c=b.getCenter(new THREE.Vector3()),z=b.getSize(new THREE.Vector3());
const cam=new THREE.PerspectiveCamera(30,600/800,.01,100);cam.position.set(c.x,c.y,c.z+z.y*2.1);cam.lookAt(c);r.render(s,cam);
let n=0;o.traverse(m=>{if(m.isMesh)n+=m.geometry.index?m.geometry.index.count/3:m.geometry.attributes.position.count/3});window.INFO={size:z.toArray(),tris:n};window.DONE=1},undefined,e=>{window.INFO=String(e);window.DONE=1});
</script></body></html>`;
const M={'.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary','.html':'text/html'};
const srv=createServer(async(q,r)=>{const u=decodeURIComponent(new URL(q.url,'http://x').pathname);if(u=='/v.html'){r.writeHead(200,{'content-type':'text/html'});return r.end(page)}try{const p=u.startsWith('/@abs/')?u.slice(5):join(SITE,u);r.writeHead(200,{'content-type':M[extname(p)]||'application/octet-stream'});r.end(await readFile(p))}catch{r.writeHead(404);r.end()}}).listen(0);
const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:600,height:800}});await p.goto(`http://localhost:${srv.address().port}/v.html`);await p.waitForFunction(()=>window.DONE,null,{timeout:120000});
console.log(JSON.stringify(await p.evaluate(()=>window.INFO)));await p.screenshot({path:OUT});await b.close();srv.close();
