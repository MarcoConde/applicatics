const fs = require('fs')
const { SourceMapConsumer } = require('source-map')

async function run() {
  const args = process.argv.slice(2)
  if (args.length < 3) {
    console.error('Usage: node map_stack.js <map_file> <line> <column>')
    process.exit(2)
  }
  const [mapFile, lineStr, colStr] = args
  const line = parseInt(lineStr, 10)
  const column = parseInt(colStr, 10)

  const raw = fs.readFileSync(mapFile, 'utf8')
  const sm = JSON.parse(raw)
  const consumer = await new SourceMapConsumer(sm)
  const pos = consumer.originalPositionFor({ line, column })
  console.log('Mapped to:', pos)
  consumer.destroy()
}

run().catch(err => { console.error(err); process.exit(1) })
