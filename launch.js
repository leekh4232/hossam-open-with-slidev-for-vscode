// Hossam Open with Slidev — terminal launcher.
// The extension runs this in the terminal, with the launch info (base64url JSON) in OWS_INFO. This prints a short colored banner
// (file, root, port, theme, preview, the exact command), then runs the Slidev command in the same terminal
// with stdio inherited, so Slidev's own output, colors and keyboard shortcuts work as usual.
// Exits with Slidev's exit code, and writes it to info.exitFile so the extension can tell when the server died before it answered.
const { spawn } = require('child_process')
const fs = require('fs')
const path = require('path')

const info = JSON.parse(Buffer.from(process.env.OWS_INFO || '', 'base64url').toString('utf8'))
const color = process.stdout.isTTY && !process.env.NO_COLOR
const c = (code, s) => color ? `\x1b[${code}m${s}\x1b[0m` : s
const dim = s => c('2', s), bold = s => c('1', s), cyan = s => c('36', s), green = s => c('32', s), yellow = s => c('33', s), red = s => c('31', s), magenta = s => c('35', s)
const rule = dim('─'.repeat(48))
const row = (k, v) => console.log(`  ${dim(k.padEnd(9))} ${v}`)

console.log()
console.log(`  ${magenta('◆')} ${bold('Hossam Open with Slidev')}`)
console.log(`  ${rule}`)
row('File', cyan(info.file))
row('Root', info.root)
row('Port', `${green(String(info.port))}${info.busy && info.busy.length ? dim(`   (${info.busy.join(', ')} in use)`) : ''}`)
row('Theme', info.theme)
row('Preview', info.preview)
if (info.present) {
  row('Audience', cyan(info.present.audience))
  row('Presenter', cyan(info.present.presenter))
}
console.log(`  ${rule}`)
console.log(`  ${dim('$')} ${info.shown}`)
console.log(`  ${dim(`Waiting for ${info.url} — the preview opens when the server answers.`)}`)
console.log()

// The extension creates the file and deletes it once it stops waiting: 'r+' writes only while it is there.
process.on('exit', code => { try { fs.writeFileSync(info.exitFile, String(code), { flag: 'r+' }) } catch { /* nobody is waiting */ } })
process.on('SIGINT', () => { /* Ctrl+C reaches Slidev too; exit with its code below */ })
// When the deck or theme path has brackets ("[01] course"), preload glob-fix.js into Slidev so components are found
// (through NODE_OPTIONS, so it also reaches a command the user wrote). NODE_OPTIONS takes a quoted path where a
// backslash escapes, so use forward slashes on Windows too.
// percent-fix.js does the same for a "%" in a path, which leaves the page blank otherwise.
// vite-cache.js is always preloaded: it keeps the Vite caches of decks running at the same time apart.
const env = { ...process.env, ...info.env, OWS_PORT: String(info.port) }
const paths = info.root + info.file + info.shown
const preload = ['vite-cache.js', ...(/[[\]]/.test(paths) ? ['glob-fix.js'] : []), ...(paths.includes('%') ? ['percent-fix.js'] : [])]
env.NODE_OPTIONS = [env.NODE_OPTIONS, ...preload.map(f => `--require "${path.join(__dirname, 'plugin', 'server', f).replace(/\\/g, '/')}"`)].filter(Boolean).join(' ')
const child = spawn(info.command, { cwd: info.root, shell: true, stdio: 'inherit', env })
child.on('error', e => { console.error(`\n  ${red('✖')} Could not start Slidev: ${e.message}`); process.exit(1) })
child.on('exit', (code, signal) => {
  if (code !== 0) console.log(`\n  ${yellow('■')} Slidev exited ${signal ? `on ${signal}` : `with code ${code}`}.`)
  process.exit(code ?? 1)
})
