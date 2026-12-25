// Optional refresh when changing the Pyodide version. The packaged wheels are tracked.
import { createHash } from "node:crypto"
import { readFile, writeFile, mkdir } from "node:fs/promises"
const {packages}=JSON.parse(await readFile("node_modules/pyodide/pyodide-lock.json"))
const {version}=JSON.parse(await readFile("node_modules/pyodide/package.json"))
await mkdir('wheels',{recursive:true})
for(const name of ['numpy','pillow','opencv-python']){
  const {file_name,sha256}=packages[name]
  const url='https://cdn.jsdelivr.net/pyodide/v'+version+'/full/'+file_name
  const res=await fetch(url)
  if(!res.ok)throw Error(res.status+' '+url)
  const bytes=Buffer.from(await res.arrayBuffer())
  if(createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Package checksum failed')
  await writeFile('wheels/'+file_name,bytes)
  console.log(name,bytes.length)
}
