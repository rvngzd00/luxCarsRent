import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import { meshopt, prune } from '@gltf-transform/functions'
import validator from 'gltf-validator'
import fs from 'node:fs/promises'
import '../rig.mjs'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
for (let name of ['v12-grand-coupe', 'super-saloon', 'electric-sports-saloon']) {
  const file = 'public/models/' + name + '.glb',
    input = await fs.readFile(file)
  const { issues } = await validator.validateBytes(input)
  console.log(file, 'rig validation', issues.numErrors, 'errors', issues.numWarnings, 'warnings')
  if (issues.numErrors) throw Error('Invalid input')
  const doc = await io.read(file)
  await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 15 }))
  const bytes = await io.writeBinary(doc)
  const decoded = await io.readBinary(bytes)
  if (
    !decoded
      .getRoot()
      .listNodes()
      .some((n) => n.getName() === 'DriverHinge')
  )
    throw Error('Lost hinge')
  console.log(file, 'meshopt round trip', input.length, 'to', bytes.length)
  await fs.writeFile(file, bytes)
}
