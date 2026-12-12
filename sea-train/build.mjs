import {build} from 'esbuild'
import {readFileSync as read,writeFileSync} from 'node:fs'
const bundle=await build({entryPoints:['scene.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2020'})
const script=bundle.outputFiles[0].text.replace('sky.webp',()=> 'data:image/webp;base64,'+read('sky.webp').toString('base64'))
const html=read('template.html','utf8').replace('<!--app-->',()=>'<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>')
writeFileSync('index.html',html+'\n<!--\n'+read('node_modules/three/LICENSE','utf8')+'-->')
