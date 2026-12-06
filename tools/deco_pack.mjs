import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, unpartition, prune, dedup, dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const SRC = process.argv[2], OUT = process.argv[3], names = process.argv.slice(4);
const fs = await import("fs"); const pth = n => fs.existsSync(`${SRC}/${n}.glb`) ? `${SRC}/${n}.glb` : `${SRC}/${n}.gltf`;
const base = await io.read(pth(names[0]));
const fix = (doc, nm) => { const sc = doc.getRoot().listScenes(); const s = sc[sc.length - 1]; const g = doc.createNode(nm); s.listChildren().forEach(c => { s.removeChild(c); g.addChild(c); }); s.addChild(g); };
fix(base, names[0]);
for (const n of names.slice(1)) { const d = await io.read(pth(n)); fix(d, n); const map = mergeDocuments(base, d); }
const root = base.getRoot(); const scenes = root.listScenes(); const main = scenes[0];
for (const s of scenes.slice(1)) { s.listChildren().forEach(c => { s.removeChild(c); main.addChild(c); }); s.dispose(); }
root.setDefaultScene(main);
await base.transform(dequantize(), unpartition(), dedup(), prune());
for (const e of root.listExtensionsUsed()) if (/meshopt|quantization/.test(e.extensionName)) e.dispose();
await io.write(OUT, base);
console.log('ok', main.listChildren().map(c => c.getName()).join(' '));
