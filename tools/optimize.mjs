// raw Blender exports -> compact runtime GLBs. Positions stay unquantised so authored pivots survive.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder, resample, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import fs from 'node:fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
fs.mkdirSync('public/models', { recursive: true });
for (const f of fs.readdirSync('assets/raw').filter(f => f.endsWith('.glb'))) {
  const d = await io.read(`assets/raw/${f}`);
  await d.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true }), weld(), resample(), quantize({ pattern: /^(NORMAL|COLOR|WEIGHTS|JOINTS)(_\d+)?$/, quantizeNormal: 8, quantizeColor: 8 }), reorder({ encoder: MeshoptEncoder }));
  d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(`public/models/${f}`, d);
  console.log(f.padEnd(18), fs.statSync(`assets/raw/${f}`).size, '->', fs.statSync(`public/models/${f}`).size);
}
